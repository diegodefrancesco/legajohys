import { ErrorConocido } from '../lib/computadora';
import { codigoDe, ErrorDeLaBase } from '../lib/db/conexion';

/**
 * Corre un comando. Si falla, dice qué pasó y termina con error, que es lo que frena la
 * publicación. De un error inesperado se muestra solo su clase y su código: el mensaje podría
 * llevar la dirección de la base o su clave.
 */
export async function correr(alFallar: string, hacer: () => Promise<void>): Promise<void> {
  try {
    await hacer();
  } catch (error) {
    console.error(`\n${alFallar}.\n${contar(error)}\n`);
    process.exitCode = 1;
  }
}

function contar(error: unknown): string {
  if (error instanceof ErrorDeLaBase || error instanceof ErrorConocido) return error.message;
  if (!(error instanceof Error)) return 'Error inesperado.';
  const codigo = codigoDe(error);
  const detalle = codigo ? ` (código ${codigo})` : '';
  const donde = error.stack
    ?.split('\n')
    .filter((linea) => /^\s+at /.test(linea))
    .slice(0, 5)
    .join('\n');
  return `Error inesperado: ${error.name}${detalle}.\n${donde ?? ''}`;
}
