import { and, eq, isNotNull, isNull, lt, or, sql } from 'drizzle-orm';
import { type Base, obtenerBase } from '../db/base';
import { actividad } from '../db/tablas';
import { sinContarQue } from './anotar';

/**
 * Borra la IP, el navegador y el sistema de las entradas de más de 12 meses, salvo en las firmas.
 * Cada una guarda qué día se limpió. Repetirla no cambia nada. Devuelve cuántas limpió.
 */
export async function limpiarConexiones(base: Base = obtenerBase()): Promise<number> {
  const { rowCount } = await sinContarQue(() =>
    base
      .update(actividad)
      .set({ ip: null, navegador: null, sistema: null, limpiadaEl: sql`now()` })
      .where(
        and(
          lt(actividad.cuando, sql`now() - interval '12 months'`),
          eq(actividad.esFirma, false),
          isNull(actividad.limpiadaEl),
          or(isNotNull(actividad.ip), isNotNull(actividad.navegador), isNotNull(actividad.sistema)),
        ),
      ),
  );
  return rowCount ?? 0;
}
