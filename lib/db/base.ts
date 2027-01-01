import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { obtenerPool } from './conexion';

/** La base, o una operación ya empezada en ella. */
export type Base = NodePgDatabase;

/** La base de esta instalación, para leer y guardar. */
export function obtenerBase(): Base {
  return drizzle(obtenerPool());
}
