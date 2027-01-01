import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { drizzle } from 'drizzle-orm/node-postgres';
import type { Client } from 'pg';
import { onTestFinished } from 'vitest';
import { DIRECCION_DE_LA_COMPUTADORA } from '@/lib/computadora';
import { actualizarLaBase } from '@/lib/db/actualizar';
import type { Base } from '@/lib/db/base';
import { conectar, crearPool } from '@/lib/db/conexion';

export const SERVIDOR = process.env.SERVIDOR_DE_PRUEBAS ?? DIRECCION_DE_LA_COMPUTADORA;

/** La carpeta de uno de los juegos de cambios que existen solo para las pruebas. */
export function cambiosDeEjemplo(nombre: string): string {
  return fileURLToPath(new URL(`./cambios-de-ejemplo/${nombre}`, import.meta.url));
}

/** Crea una base vacía para una sola prueba, y la borra cuando termina. */
export async function baseDescartable(): Promise<{ direccion: string; cliente: Client }> {
  const nombre = `prueba_${randomBytes(6).toString('hex')}`;
  const servidor = await conectar(SERVIDOR, { esperaMaxima: 10_000 });
  await servidor.query(`create database ${nombre}`);

  const url = new URL(SERVIDOR);
  url.pathname = `/${nombre}`;
  const cliente = await conectar(url.href, { esperaMaxima: 10_000 });

  onTestFinished(async () => {
    await cliente.end();
    await servidor.query(`drop database ${nombre} with (force)`);
    await servidor.end();
  });
  return { direccion: url.href, cliente };
}

export async function existeLaTabla(cliente: Client, tabla: string): Promise<boolean> {
  const { rows } = await cliente.query<{ existe: boolean }>(
    'select to_regclass($1) is not null as existe',
    [tabla],
  );
  return rows[0]!.existe;
}

/** Una base con las tablas de LegajoHYS, y varias conexiones como las de la aplicación. */
export async function instalacionAlDia(): Promise<{
  direccion: string;
  cliente: Client;
  base: Base;
}> {
  const { direccion, cliente } = await baseDescartable();
  await actualizarLaBase({ direccion, carpeta: 'drizzle' });
  const pool = crearPool(direccion);
  onTestFinished(() => pool.end());
  return { direccion, cliente, base: drizzle(pool) };
}
