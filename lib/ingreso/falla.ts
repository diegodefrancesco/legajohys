import { ErrorAlAnotar } from '../actividad/anotar';
import { codigoDe } from '../db/conexion';

/**
 * Algo del ingreso no anduvo. Lo que falló de verdad puede llevar un correo, una contraseña o un
 * enlace, y esto termina en el registro del hosting: dice solo el código de la base.
 */
export class ErrorDelIngreso extends Error {
  override name = 'ErrorDelIngreso';
}

/** Corre algo del ingreso. Si falla, el error no cuenta con qué datos era. */
export async function sinContarDatos<T>(hacer: () => Promise<T>): Promise<T> {
  try {
    return await hacer();
  } catch (error) {
    // Estos dos ya están escritos sin decir nada de nadie.
    if (error instanceof ErrorDelIngreso || error instanceof ErrorAlAnotar) throw error;
    const codigo = codigoDe(error);
    throw new ErrorDelIngreso(`Falló una operación del ingreso${codigo && ` (código ${codigo})`}.`);
  }
}
