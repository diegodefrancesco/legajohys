import { desc, sql } from 'drizzle-orm';
import type { Base } from '../db/base';
import { correosDePrueba } from '../db/tablas';
import { nuevoId } from '../id';
import { type Entorno, esInstalacionDePrueba } from '../instalacion-de-prueba';

export type Correo = { para: string; asunto: string; texto: string };

/** Los de prueba que se guardan. Los más viejos se van borrando. */
const CUANTOS = 50;

/** Si esta instalación puede mandar correos. Por ahora, solo las de prueba, que los guardan. */
export function puedeMandarCorreos(entorno: Entorno = process.env): boolean {
  return esInstalacionDePrueba(entorno);
}

/**
 * Manda un correo. En una instalación de prueba no sale: queda guardado, para poder mirarlo.
 * Va después de guardar lo demás: un correo mandado no se puede deshacer.
 */
export async function mandarCorreo(
  correo: Correo,
  { base, entorno = process.env }: { base: Base; entorno?: Entorno },
): Promise<void> {
  if (!puedeMandarCorreos(entorno)) throw new Error('Esta instalación no puede mandar correos.');
  await base.insert(correosDePrueba).values({ id: nuevoId(), cuando: new Date(), ...correo });
  await base.execute(
    sql`delete from ${correosDePrueba} where id not in (select id from ${correosDePrueba} order by cuando desc, id desc limit ${CUANTOS})`,
  );
}

/** Los que se habrían mandado, del último al primero. */
export async function correosGuardados(base: Base) {
  return base
    .select()
    .from(correosDePrueba)
    .orderBy(desc(correosDePrueba.cuando), desc(correosDePrueba.id));
}
