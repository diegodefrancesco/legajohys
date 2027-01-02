import { execFileSync, type ExecFileSyncOptions } from 'node:child_process';
import type { Entorno } from './instalacion-de-prueba';

/**
 * La base que se prende en la computadora de quien programa (compose.yaml). No es un secreto:
 * se abre solo desde esa misma computadora.
 */
export const DIRECCION_DE_LA_COMPUTADORA =
  'postgresql://legajohys:legajohys@127.0.0.1:54329/legajohys';

/**
 * Las claves para trabajar en la computadora. Tampoco son secretos: abren solo la aplicación que se
 * prende ahí, con datos inventados. En internet, cada instalación tiene las suyas.
 */
const DE_LA_COMPUTADORA = {
  INSTALACION_DE_PRUEBA: 'si',
  BETTER_AUTH_SECRET: 'solo-para-la-computadora-de-quien-programa',
  BETTER_AUTH_URL: 'http://localhost:3000',
  CRON_SECRET: 'clave-de-la-computadora-para-la-tarea-diaria',
  CLAVE_DE_LOS_FICTICIOS: 'faro tortuga mandarina',
  // Lo completa Next con la conexión que recibe. Sin esto no se frena a quien prueba contraseñas.
  ENCABEZADO_IP: 'x-forwarded-for',
};

/**
 * Las variables para trabajar en la computadora, sin cargar nada a mano. La base es siempre
 * la local, aunque haya otra dirección cargada. Las demás se pueden cambiar o vaciar, para probar.
 */
export function entornoDeLaComputadora(entorno: Entorno = process.env): Entorno {
  return { ...DE_LA_COMPUTADORA, ...entorno, DATABASE_URL: DIRECCION_DE_LA_COMPUTADORA };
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
