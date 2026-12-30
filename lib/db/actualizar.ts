import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DrizzleQueryError } from 'drizzle-orm/errors';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { DatabaseError } from 'pg';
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
        // Aplica todos los pendientes en una sola transacción: si uno falla, no queda ninguno.
        await migrate(drizzle(cliente), { migrationsFolder: carpeta });
        return cambiosPendientes(cambios, aplicados).map((cambio) => cambio.tag);
      },
      { esperaDelTurno },
    );
  } catch (error) {
    throw explicarFalla(error, cambios, carpeta);
  } finally {
    await cliente.end().catch(() => {});
  }
}

function leerCambios(carpeta: string): Cambio[] {
  const indice = JSON.parse(readFileSync(join(carpeta, 'meta', '_journal.json'), 'utf8')) as {
    entries: Cambio[];
  };
  return indice.entries;
}

/**
 * Cuenta qué cambio falló. El mensaje original se muestra solo si habla de la estructura de
 * la base: los demás pueden traer datos guardados.
 */
function explicarFalla(error: unknown, cambios: Cambio[], carpeta: string): ErrorDeLaBase {
  if (error instanceof ErrorDeLaBase) return error;

  const causa = error instanceof DrizzleQueryError ? error.cause : error;
  if (!(causa instanceof DatabaseError)) {
    return new ErrorDeLaBase(
      `Se cortó la conexión con la base mientras se actualizaba. No quedó nada a medias: volvé a publicar.${conCodigo(codigoDe(error))}`,
    );
  }

  const consulta = error instanceof DrizzleQueryError ? error.query : undefined;
  const cambio =
    consulta &&
    cambios.find(({ tag }) => readFileSync(join(carpeta, `${tag}.sql`), 'utf8').includes(consulta));
  const donde = cambio ? `Falló el cambio ${cambio.tag}` : 'Falló la actualización de la base';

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
