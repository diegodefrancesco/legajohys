import { type SQL, sql } from 'drizzle-orm';
import type { Base } from '../db/base';
import { enlaces, frenos, intentos, lineasDeIntentos, sesiones } from '../db/tablas';

/** Cuántas filas de cada tabla se borran por vez, para no demorar a quien está ingresando. */
const DE_A = 200;

/**
 * Borra lo que ya no hace falta para ingresar. No hay una tarea aparte: se hace cada vez que
 * alguien ingresa o lo intenta. Si falla, queda para la próxima.
 */
export async function limpiarLoVencido(base: Base): Promise<void> {
  const ahora = new Date();
  const haceUnaHora = new Date(ahora.getTime() - 60 * 60_000).toISOString();
  const momento = (cuando: string) => sql`${cuando}::timestamptz`;
  const vencidos: [SQL, SQL][] = [
    [sql`${intentos}`, sql`cuando <= ${momento(haceUnaHora)}`],
    [sql`${frenos}`, sql`ultimo <= ${momento(haceUnaHora)}`],
    [sql`${lineasDeIntentos}`, sql`vence <= ${momento(ahora.toISOString())}`],
    [sql`${enlaces}`, sql`vence <= ${momento(ahora.toISOString())}`],
    [sql`${sesiones}`, sql`vence <= ${momento(ahora.toISOString())}`],
  ];
  try {
    for (const [tabla, cuales] of vencidos) {
      // Lo que otro está usando en este momento se saltea.
      await base.execute(
        sql`delete from ${tabla} where ctid = any(array(select ctid from ${tabla} where ${cuales} limit ${DE_A} for update skip locked))`,
      );
    }
  } catch {
    // Quien ingresa no tiene nada que hacer con esto.
  }
}
