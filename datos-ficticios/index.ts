import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { actividadFicticia } from './actividad';
import { ingresoFicticio } from './ingreso';

/**
 * Un grupo de datos para probar. Son siempre inventados: nunca llevan datos de empresas ni
 * de trabajadores reales.
 */
export type DatosFicticios = {
  nombre: string;
  /**
   * Carga los datos. Los identificadores y las fechas van fijos, escritos en el archivo, para
   * que reponerlos dos veces deje exactamente lo mismo. La contraseña es la de los usuarios: no
   * está escrita acá, porque estas instalaciones también se abren desde internet.
   */
  cargar: (base: NodePgDatabase, contrasena: string) => Promise<void>;
};

/**
 * Lo que se repone al volver al estado inicial, en orden: primero lo que otros necesitan.
 * Cada grupo va en su propio archivo de esta carpeta, y acá se suma una línea.
 */
export const datosFicticios: DatosFicticios[] = [ingresoFicticio, actividadFicticia];
