import { execSync } from 'node:child_process';
import { prenderLaBaseLocal } from '../../lib/computadora';
import { actualizarLaBase } from '../../lib/db/actualizar';
import { conectar } from '../../lib/db/conexion';
import { reponerLosDatos } from '../../lib/db/reponer';
import {
  BASE_AL_DIA,
  BASE_SIN_DATOS,
  BASE_SIN_PREPARAR,
  direccionDe,
  INSTALACIONES,
  SERVIDOR,
} from './instalaciones';

/** Crea las bases de estas pruebas y publica en una, con el mismo comando que el hosting. */
if (!process.env.SERVIDOR_DE_PRUEBAS) prenderLaBaseLocal();

const servidor = await conectar(SERVIDOR, { esperaMaxima: 10_000 });
for (const base of [BASE_AL_DIA, BASE_SIN_DATOS, BASE_SIN_PREPARAR]) {
  await servidor.query(`drop database if exists ${base} with (force)`);
  await servidor.query(`create database ${base}`);
}
await servidor.end();

execSync('pnpm build', {
  stdio: 'inherit',
  env: { ...process.env, DATABASE_URL: direccionDe(BASE_AL_DIA) },
});

await reponerLosDatos({ entorno: INSTALACIONES.alDia.entorno, confirmar: async () => true });
await actualizarLaBase({ direccion: direccionDe(BASE_SIN_DATOS), carpeta: 'drizzle' });
