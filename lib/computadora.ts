import { execFileSync, type ExecFileSyncOptions } from 'node:child_process';
import type { Entorno } from './instalacion-de-prueba';

/**
 * La base que se prende en la computadora de quien programa (compose.yaml). No es un secreto:
 * se abre solo desde esa misma computadora.
 */
export const DIRECCION_DE_LA_COMPUTADORA =
  'postgresql://legajohys:legajohys@127.0.0.1:54329/legajohys';

/**
 * Las variables para trabajar en la computadora, sin cargar nada a mano. La base es siempre
 * la local, aunque haya otra dirección cargada. La marca se puede sacar, para probar sin ella.
 */
export function entornoDeLaComputadora(entorno: Entorno = process.env): Entorno {
  return {
    ...entorno,
    DATABASE_URL: DIRECCION_DE_LA_COMPUTADORA,
    INSTALACION_DE_PRUEBA: entorno.INSTALACION_DE_PRUEBA ?? 'si',
  };
}

/** Un problema para el que ya se sabe qué tiene que hacer la persona. */
export class ErrorConocido extends Error {
  override name = 'ErrorConocido';
}

function docker(argumentos: string[], opciones: ExecFileSyncOptions): void {
  execFileSync('docker', argumentos, opciones);
}

/** Prende la base local y espera a que responda. Si ya estaba prendida, no hace nada. */
export function prenderLaBaseLocal(): void {
  try {
    docker(['info'], { stdio: 'ignore', timeout: 30_000 });
  } catch {
    throw new ErrorConocido(
      'Docker Desktop está apagado o no está instalado. Abrilo, esperá a que termine de arrancar y volvé a correr el comando.',
    );
  }
  try {
    docker(['compose', 'up', '--detach', '--wait'], { stdio: ['ignore', 'ignore', 'pipe'] });
  } catch (error) {
    const detalle = error instanceof Error && 'stderr' in error ? String(error.stderr).trim() : '';
    throw new ErrorConocido(`No se pudo prender la base de la computadora.\n${detalle}`);
  }
}
