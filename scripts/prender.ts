import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { fileURLToPath } from 'node:url';
import { entornoDeLaComputadora, ErrorConocido, prenderLaBaseLocal } from '../lib/computadora';
import { leerDireccion } from '../lib/db/conexion';
import { actualizarYContarlo } from './actualizar-base';
import { correr } from './correr';

const PUERTO = 3000;

/** Prende todo en la computadora: la base, sus cambios y la aplicación. */
await correr('No se pudo prender LegajoHYS', async () => {
  await comprobarQueElPuertoEsteLibre();

  const entorno = entornoDeLaComputadora();
  console.log('Prendiendo la base de la computadora…');
  prenderLaBaseLocal();
  await actualizarYContarlo(leerDireccion(entorno));

  console.log(`\nLegajoHYS se abre en http://localhost:${PUERTO}`);
  console.log('Para apagarlo, apretá Ctrl + C en esta ventana.\n');
  // Con «localhost» se abre solo desde esta computadora, y no desde el resto de la red.
  const next = fileURLToPath(new URL('../node_modules/next/dist/bin/next', import.meta.url));
  const aplicacion = spawn(
    process.execPath,
    [next, 'dev', '--hostname', 'localhost', '--port', String(PUERTO)],
    {
      stdio: 'inherit',
      env: entorno as NodeJS.ProcessEnv,
    },
  );
  // Ctrl + C le llega también a la aplicación: se espera a que termine ella.
  process.on('SIGINT', () => {});
  process.on('SIGTERM', () => aplicacion.kill());
  aplicacion.on('exit', (codigo) => process.exit(codigo ?? 0));
});

async function comprobarQueElPuertoEsteLibre(): Promise<void> {
  await new Promise<void>((libre, ocupado) => {
    const servidor = createServer();
    servidor.once('error', () =>
      ocupado(
        new ErrorConocido(
          `El puerto ${PUERTO} está ocupado: quizás LegajoHYS ya está prendido en otra ventana. Cerralo ahí y volvé a correr el comando.`,
        ),
      ),
    );
    // En la misma dirección que la aplicación: en otra, Windows no avisa que está ocupado.
    servidor.listen(PUERTO, 'localhost', () => servidor.close(() => libre()));
  });
}
