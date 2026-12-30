import { drizzle } from 'drizzle-orm/node-postgres';
import { escapeIdentifier } from 'pg';
import { type DatosFicticios, datosFicticios } from '@/datos-ficticios';
import indice from '@/drizzle/meta/_journal.json';
import { type Entorno, esInstalacionDePrueba } from '../instalacion-de-prueba';
import { type Cambio, cambiosAplicados, cambiosPendientes } from './cambios';
import { conCandado } from './candado';
import { conectar, ErrorDeLaBase, leerDireccion } from './conexion';
import { tablasDeLaBase } from './tablas-de-la-base';

/**
 * Vuelve al estado inicial: vacía todas las tablas y carga los datos ficticios, todo junto o
 * nada. Funciona solo en una instalación marcada como de prueba. Devuelve `false` si la
 * persona no confirmó.
 */
export async function reponerLosDatos({
  entorno,
  confirmar,
  datos = datosFicticios,
  cambios = indice.entries,
}: {
  entorno: Entorno;
  confirmar: (direccion: string) => Promise<boolean>;
  datos?: DatosFicticios[];
  cambios?: Cambio[];
}): Promise<boolean> {
  if (!esInstalacionDePrueba(entorno)) {
    throw new ErrorDeLaBase(
      'Esta instalación no está marcada como de prueba, y este comando borra todo. No se tocó nada.',
    );
  }
  const direccion = leerDireccion(entorno);
  if (!(await confirmar(direccion))) return false;

  const cliente = await conectar(direccion);
  try {
    await conCandado(cliente, async () => {
      const aplicados = await cambiosAplicados(cliente);
      if (aplicados === null || cambiosPendientes(cambios, aplicados).length > 0) {
        throw new ErrorDeLaBase('La base no está al día. No se tocó nada: actualizala primero.');
      }
      await cliente.query('begin');
      try {
        const tablas = (await tablasDeLaBase(cliente))
          // La cuenta de los cambios de la base no son datos: si se borra, no se puede actualizar.
          .filter(({ esquema }) => esquema !== 'drizzle')
          .map(({ esquema, nombre }) => `${escapeIdentifier(esquema)}.${escapeIdentifier(nombre)}`);
        if (tablas.length > 0) {
          await cliente.query(`truncate table ${tablas.join(', ')} restart identity`);
        }
        const base = drizzle(cliente);
        for (const grupo of datos) await grupo.cargar(base);
        await cliente.query('commit');
      } catch (error) {
        await cliente.query('rollback').catch(() => {});
        throw error;
      }
    });
    return true;
  } finally {
    await cliente.end().catch(() => {});
  }
}
