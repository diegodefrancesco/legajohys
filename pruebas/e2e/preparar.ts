import { execSync } from 'node:child_process';
import { prenderLaBaseLocal } from '../../lib/computadora';
import { conectar } from '../../lib/db/conexion';
import { BASE_AL_DIA, BASE_SIN_PREPARAR, direccionDe, SERVIDOR } from './instalaciones';

/** Crea las bases de estas pruebas y publica en una, con el mismo comando que el hosting. */
if (!process.env.SERVIDOR_DE_PRUEBAS) prenderLaBaseLocal();

const servidor = await conectar(SERVIDOR, { esperaMaxima: 10_000 });
for (const base of [BASE_AL_DIA, BASE_SIN_PREPARAR]) {
  await servidor.query(`drop database if exists ${base} with (force)`);
  await servidor.query(`create database ${base}`);
}
await servidor.end();

execSync('pnpm build', {
  stdio: 'inherit',
  env: { ...process.env, DATABASE_URL: direccionDe(BASE_AL_DIA) },
});
