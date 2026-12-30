import type { Pool } from 'pg';
import indice from '@/drizzle/meta/_journal.json';
import { type Cambio, cambiosAplicados, cambiosPendientes } from './cambios';
import { esperarLaBase, obtenerPool } from './conexion';

export type EstadoDeLaBase = 'al-dia' | 'faltan-cambios' | 'no-responde';

/** Dice si la base responde y si tiene todos los cambios de esta versión. */
export async function estadoDeLaBase({
  pool,
  cambios = indice.entries,
  esperaMaxima = 8_000,
}: { pool?: Pool; cambios?: Cambio[]; esperaMaxima?: number } = {}): Promise<EstadoDeLaBase> {
  try {
    const base = pool ?? obtenerPool();
    const aplicados = await esperarLaBase(() => cambiosAplicados(base), { esperaMaxima });
    if (aplicados === null) return 'faltan-cambios';
    return cambiosPendientes(cambios, aplicados).length === 0 ? 'al-dia' : 'faltan-cambios';
  } catch {
    // El motivo no se muestra ni se anota: podría llevar la dirección de la base.
    return 'no-responde';
  }
}
