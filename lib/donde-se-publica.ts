import type { Entorno } from './instalacion-de-prueba';

/**
 * Dice si el hosting está armando una copia de prueba, por ejemplo la de un Pull Request.
 * Esa copia no puede cambiar la base de la instalación.
 *
 * Netlify y Vercel lo informan en una variable. En cualquier otro hosting no hay ninguna de
 * las dos, y se toma como la publicación de verdad.
 */
export function esCopiaDePrueba(entorno: Entorno = process.env): boolean {
  if (entorno.NETLIFY === 'true' && entorno.CONTEXT) return entorno.CONTEXT !== 'production';
  if (entorno.VERCEL_ENV) return entorno.VERCEL_ENV !== 'production';
  return false;
}
