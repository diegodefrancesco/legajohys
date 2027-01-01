import { sql } from 'drizzle-orm';
import type { Base } from './base';

/**
 * Hace que dos operaciones sobre lo mismo pasen de a una: la segunda espera a que termine la
 * primera. Vale adentro de una transacción, hasta que termina.
 */
export async function esperarTurno(base: Base, que: string): Promise<void> {
  await base.execute(sql`select pg_advisory_xact_lock(hashtextextended(${que}, 0))`);
}
