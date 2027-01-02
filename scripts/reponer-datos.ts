import { existsSync, readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { parseEnv } from 'node:util';
import { entornoDeLaComputadora, ErrorConocido, prenderLaBaseLocal } from '../lib/computadora';
import { confirmarLaBase } from '../lib/confirmar-base';
import { reponerLosDatos } from '../lib/db/reponer';
import { type Entorno, esInstalacionDePrueba } from '../lib/instalacion-de-prueba';
import { leerVariable } from '../lib/variables';
import { correr } from './correr';

const ARCHIVO = '.env.prueba';

/** Borra todo y repone los datos ficticios, solo en una instalación de prueba. */
await correr('No se repusieron los datos', async () => {
  const entorno = elegirLaInstalacion(process.argv[2]);
  const listo = await reponerLosDatos({
    entorno,
    confirmar: (direccion) => confirmarLaBase(direccion, preguntar),
  });
  console.log(
    listo
      ? 'Listo: la base volvió al estado inicial, con los datos ficticios.'
      : '\nCancelado. No se tocó nada.',
  );
});

function elegirLaInstalacion(cual: string | undefined): Entorno {
  if (cual === '--computadora') {
    const entorno = entornoDeLaComputadora();
    if (esInstalacionDePrueba(entorno)) prenderLaBaseLocal();
    return entorno;
  }
  if (cual === '--internet') {
    if (!existsSync(ARCHIVO)) {
      throw new ErrorConocido(
        `Falta el archivo ${ARCHIVO}, con DATABASE_URL, INSTALACION_DE_PRUEBA y CLAVE_DE_LOS_FICTICIOS de la instalación de prueba.`,
      );
    }
    // Vale solo lo que dice el archivo, aunque haya otra dirección cargada.
    const entorno = parseEnv(readFileSync(ARCHIVO, 'utf8'));
    if (!leerVariable('CLAVE_DE_LOS_FICTICIOS', entorno)) {
      throw new ErrorConocido(
        `Falta una línea en ${ARCHIVO}: CLAVE_DE_LOS_FICTICIOS=, con la contraseña que elijas para los usuarios ficticios. No se tocó nada.`,
      );
    }
    return entorno;
  }
  throw new ErrorConocido('Usá pnpm datos:reponer o pnpm datos:reponer:internet.');
}

function preguntar(pregunta: string): Promise<string> {
  return new Promise((responder) => {
    const consola = createInterface({ input: process.stdin, output: process.stdout });
    // Si se cierra la ventana o se corta con Ctrl + C, vale como no confirmar.
    consola.once('close', () => responder(''));
    consola.question(pregunta, (respuesta) => {
      responder(respuesta);
      consola.close();
    });
  });
}
