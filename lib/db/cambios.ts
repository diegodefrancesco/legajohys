import type { ClientBase, Pool } from 'pg';
import { codigoDe } from './conexion';

/** Un cambio de la base: su nombre y el momento en que se creó, que también dice su orden. */
export type Cambio = { tag: string; when: number };

const NO_EXISTE = new Set(['42P01', '3F000']); // la tabla y el esquema

/** Los cambios ya aplicados, o `null` si la base todavía no se preparó nunca. */
export async function cambiosAplicados(base: ClientBase | Pool): Promise<Set<number> | null> {
  try {
    const { rows } = await base.query<{ created_at: string }>(
      'select created_at from drizzle.__drizzle_migrations',
    );
    return new Set(rows.map((fila) => Number(fila.created_at)));
  } catch (error) {
    if (NO_EXISTE.has(codigoDe(error))) return null;
    throw error;
  }
}

export function cambiosPendientes(cambios: Cambio[], aplicados: Set<number> | null): Cambio[] {
  return cambios.filter((cambio) => !aplicados?.has(cambio.when));
}

/**
 * Busca un cambio que quedaría salteado sin que nadie se entere: la herramienta que los
 * aplica mira solo la fecha del último, y pasa por alto los que tienen una anterior.
 */
export function cambioFueraDeOrden(cambios: Cambio[], aplicados: Set<number> | null) {
  let ultimo = Math.max(0, ...(aplicados ?? []));
  return cambiosPendientes(cambios, aplicados).find((cambio) => {
    const fueraDeOrden = cambio.when <= ultimo;
    ultimo = Math.max(ultimo, cambio.when);
    return fueraDeOrden;
  });
}
