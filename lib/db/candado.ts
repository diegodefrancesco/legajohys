import type { Client } from 'pg';
import { codigoDe, ErrorDeLaBase } from './conexion';

// Un número cualquiera, siempre el mismo: identifica el candado de LegajoHYS en la base.
const CANDADO = 7_240_318_551;
const ESPERA_AGOTADA = '55P03';

/**
 * Hace algo con la base sin que otra publicación lo haga a la vez. La segunda espera su
 * turno y, si no llega, falla sin haber tocado nada.
 */
export async function conCandado<T>(
  cliente: Client,
  hacer: () => Promise<T>,
  { esperaDelTurno = 60_000 }: { esperaDelTurno?: number } = {},
): Promise<T> {
  await cliente.query("select set_config('lock_timeout', $1, false)", [`${esperaDelTurno}ms`]);
  try {
    await cliente.query('select pg_advisory_lock($1)', [CANDADO]);
  } catch (error) {
    if (codigoDe(error) !== ESPERA_AGOTADA) throw error;
    throw new ErrorDeLaBase(
      'Otra publicación está cambiando la base en este momento. No se tocó nada: esperá a que termine y volvé a publicar.',
    );
  }
  try {
    return await hacer();
  } finally {
    // Si la conexión se cortó, la base ya soltó el candado.
    await cliente.query('select pg_advisory_unlock($1)', [CANDADO]).catch(() => {});
  }
}
