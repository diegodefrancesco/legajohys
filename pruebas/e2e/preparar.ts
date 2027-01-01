import { execSync } from 'node:child_process';
import { drizzle } from 'drizzle-orm/node-postgres';
import { CARLA, ingresoFicticio, MARTA, PEDRO } from '../../datos-ficticios/ingreso';
import { prenderLaBaseLocal } from '../../lib/computadora';
import { actualizarLaBase } from '../../lib/db/actualizar';
import type { Base } from '../../lib/db/base';
import { conectar } from '../../lib/db/conexion';
import { reponerLosDatos } from '../../lib/db/reponer';
import { sesiones } from '../../lib/db/tablas';
import { nuevoId } from '../../lib/id';
import { herramienta } from '../../lib/ingreso/herramienta';
import {
  BASE_AL_DIA,
  BASE_DEL_INGRESO,
  BASE_NUEVA,
  BASE_SIN_ACTIVIDAD,
  BASE_SIN_ESTRENAR,
  BASE_SIN_PREPARAR,
  CONTRASENA,
  direccionDe,
  ENLACE_SIN_USAR,
  INSTALACIONES,
  SERVIDOR,
} from './instalaciones';
import { SESIONES } from './sesiones';

/** Crea las bases de estas pruebas y publica en una, con el mismo comando que el hosting. */
if (!process.env.SERVIDOR_DE_PRUEBAS) prenderLaBaseLocal();

const servidor = await conectar(SERVIDOR, { esperaMaxima: 10_000 });
for (const base of [
  BASE_AL_DIA,
  BASE_SIN_ACTIVIDAD,
  BASE_NUEVA,
  BASE_SIN_ESTRENAR,
  BASE_DEL_INGRESO,
  BASE_SIN_PREPARAR,
]) {
  await servidor.query(`drop database if exists ${base} with (force)`);
  await servidor.query(`create database ${base}`);
}
await servidor.end();

execSync('pnpm build', {
  stdio: 'inherit',
  env: { ...process.env, DATABASE_URL: direccionDe(BASE_AL_DIA) },
});

await reponerLosDatos({ entorno: INSTALACIONES.alDia.entorno, confirmar: async () => true });
for (const base of [BASE_SIN_ACTIVIDAD, BASE_NUEVA, BASE_SIN_ESTRENAR, BASE_DEL_INGRESO]) {
  await actualizarLaBase({ direccion: direccionDe(base), carpeta: 'drizzle' });
}
await enLaBase(BASE_SIN_ACTIVIDAD, (base) => ingresoFicticio.cargar(base, CONTRASENA));
await enLaBase(BASE_DEL_INGRESO, (base) => ingresoFicticio.cargar(base, CONTRASENA));

// Sesiones ya abiertas, para las pruebas que no son del ingreso: ingresar suma líneas al registro.
for (const base of [BASE_AL_DIA, BASE_SIN_ACTIVIDAD]) await enLaBase(base, abrirSesiones);

await enLaBase(BASE_SIN_ACTIVIDAD, async (base) => {
  const { entorno } = INSTALACIONES.sinActividad;
  const { internalAdapter } = await herramienta(base, { entorno }).$context;
  await internalAdapter.createVerificationValue({
    identifier: `reset-password:${ENLACE_SIN_USAR}`,
    value: CARLA.id,
    expiresAt: new Date(Date.now() + 24 * 60 * 60_000),
  });
});

async function abrirSesiones(base: Base): Promise<void> {
  const ahora = new Date();
  const vence = new Date(ahora.getTime() + 7 * 24 * 60 * 60_000);
  await base.insert(sesiones).values(
    (
      [
        [MARTA.id, SESIONES.marta],
        [PEDRO.id, SESIONES.pedro],
      ] as const
    ).map(([usuarioId, token]) => ({
      id: nuevoId(),
      usuarioId,
      token,
      ingreso: ahora,
      ultimoUso: ahora,
      vence,
    })),
  );
}

async function enLaBase(cual: string, hacer: (base: Base) => Promise<void>): Promise<void> {
  const conexion = await conectar(direccionDe(cual));
  try {
    await hacer(drizzle(conexion) as unknown as Base);
  } finally {
    await conexion.end();
  }
}
