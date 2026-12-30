import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DrizzleQueryError } from 'drizzle-orm/errors';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { type Client, DatabaseError } from 'pg';
import { type Cambio, cambioFueraDeOrden, cambiosAplicados, cambiosPendientes } from './cambios';
import { conCandado } from './candado';
import { codigoDe, conectar, ErrorDeLaBase } from './conexion';

/**
 * Pone la base al día: aplica los cambios que faltan, todos o ninguno. Repetirlo no cambia
 * nada. Devuelve los nombres de los que aplicó.
 */
export async function actualizarLaBase({
  direccion,
  carpeta,
  esperaMaxima,
  esperaDelTurno,
}: {
  direccion: string;
  carpeta: string;
  esperaMaxima?: number;
  esperaDelTurno?: number;
}): Promise<string[]> {
  const cambios = leerCambios(carpeta);
  const cliente = await conectar(direccion, { esperaMaxima });
  try {
    return await conCandado(
      cliente,
      async () => {
        const aplicados = await cambiosAplicados(cliente);
        const fueraDeOrden = cambioFueraDeOrden(cambios, aplicados);
        if (fueraDeOrden) {
          throw new ErrorDeLaBase(
            `El cambio ${fueraDeOrden.tag} tiene una fecha anterior a otro ya aplicado, y quedaría salteado. No se tocó nada.`,
          );
        }
        const pendientes = cambiosPendientes(cambios, aplicados);
        try {
          // Aplica todos los pendientes en una sola transacción: si uno falla, no queda ninguno.
          await migrate(drizzle(cliente), { migrationsFolder: carpeta });
        } catch (error) {
          throw await explicarFalla(error, { cliente, pendientes, carpeta });
        }
        return pendientes.map((cambio) => cambio.tag);
      },
      { esperaDelTurno },
    );
  } catch (error) {
    throw await explicarFalla(error, { cliente, pendientes: [], carpeta });
  } finally {
    await cliente.end().catch(() => {});
  }
}

function leerCambios(carpeta: string): Cambio[] {
  const indice = JSON.parse(readFileSync(join(carpeta, 'meta', '_journal.json'), 'utf8')) as {
    entries: Cambio[];
  };
  for (const { tag } of indice.entries) {
    if (!existsSync(archivoDe(tag, carpeta))) {
      throw new ErrorDeLaBase(
        `Falta el archivo ${tag}.sql, con un cambio de la base. No se tocó nada.`,
      );
    }
  }
  return indice.entries;
}

function archivoDe(tag: string, carpeta: string): string {
  return join(carpeta, `${tag}.sql`);
}

/** Dice si la conexión sigue sirviendo, después de una falla. */
async function sigueConectada(cliente: Client): Promise<boolean> {
  try {
    await cliente.query('select 1');
    return true;
  } catch {
    return false;
  }
}

/**
 * Cuenta qué cambio falló. El mensaje original se muestra solo si habla de la estructura de
 * la base: los demás pueden traer datos guardados.
 */
async function explicarFalla(
  error: unknown,
  { cliente, pendientes, carpeta }: { cliente: Client; pendientes: Cambio[]; carpeta: string },
): Promise<ErrorDeLaBase> {
  if (error instanceof ErrorDeLaBase) return error;

  const causa = error instanceof DrizzleQueryError ? error.cause : error;
  if (!(causa instanceof DatabaseError)) {
    const motivo = (await sigueConectada(cliente))
      ? 'Hubo una falla inesperada al actualizar la base. No quedó nada a medias.'
      : 'Se cortó la conexión con la base mientras se actualizaba. No quedó nada a medias: volvé a publicar.';
    return new ErrorDeLaBase(`${motivo}${conCodigo(codigoDe(error))}`);
  }

  const consulta = error instanceof DrizzleQueryError ? error.query : undefined;
  // Si dos cambios nuevos tienen la misma instrucción, se nombran los dos.
  const cuales = pendientes
    .filter(
      ({ tag }) => consulta && readFileSync(archivoDe(tag, carpeta), 'utf8').includes(consulta),
    )
    .map(({ tag }) => tag);
  const donde =
    cuales.length > 0
      ? `Falló el cambio ${cuales.join(' o ')}`
      : 'Falló la actualización de la base';

  const hablaDeLaEstructura = causa.code?.startsWith('42');
  const lugar = [
    causa.table && `tabla ${causa.table}`,
    causa.column && `columna ${causa.column}`,
    causa.constraint && `restricción ${causa.constraint}`,
  ]
    .filter(Boolean)
    .join(', ');
  const detalle = hablaDeLaEstructura ? causa.message : lugar;

  return new ErrorDeLaBase(
    `${donde}${detalle ? `: ${detalle}` : ''}. No quedó nada a medias: la base sigue como estaba.${conCodigo(causa.code)}`,
  );
}

function conCodigo(codigo: string | undefined): string {
  return codigo ? ` (código ${codigo})` : '';
}
