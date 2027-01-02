import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { drizzle } from 'drizzle-orm/node-postgres';
import type { Client } from 'pg';
import { onTestFinished, vi } from 'vitest';
import { ingresoFicticio } from '@/datos-ficticios/ingreso';
import { DIRECCION_DE_LA_COMPUTADORA } from '@/lib/computadora';
import { anotarLaIp } from '@/lib/pedido/ip';
import { actualizarLaBase } from '@/lib/db/actualizar';
import type { Base } from '@/lib/db/base';
import { conectar, crearPool } from '@/lib/db/conexion';
import { actividad } from '@/lib/db/tablas';
import { nuevoId } from '@/lib/id';

export const SERVIDOR = process.env.SERVIDOR_DE_PRUEBAS ?? DIRECCION_DE_LA_COMPUTADORA;

/** Lo que necesita una instalación de prueba, además de su base. */
export const ENTORNO_DE_PRUEBA = {
  INSTALACION_DE_PRUEBA: 'si',
  CLAVE_DE_LOS_FICTICIOS: 'faro tortuga mandarina',
  BETTER_AUTH_SECRET: 'clave-de-las-pruebas-para-las-sesiones',
  BETTER_AUTH_URL: 'https://legajo.ejemplo.com',
  CRON_SECRET: 'clave-de-las-pruebas-para-la-tarea-diaria',
};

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

export const CONTRASENA = ENTORNO_DE_PRUEBA.CLAVE_DE_LOS_FICTICIOS;

/** Una instalación con la consultora y los cuatro usuarios ficticios, y cómo usarla. */
export async function instalacionConUsuarios() {
  const instalacion = await instalacionAlDia();
  const { base, direccion } = instalacion;
  await ingresoFicticio.cargar(base, CONTRASENA);
  const entorno = { ...ENTORNO_DE_PRUEBA, DATABASE_URL: direccion };
  return {
    ...instalacion,
    entorno,
    /** Un envío nuevo de una pantalla, desde una conexión. */
    envio: (ip: string | null = '203.0.113.10') => ({
      pedido: nuevoId(),
      origen: { ip, navegador: 'Chrome', sistema: 'Android' },
      base,
      entorno,
    }),
    lineas: () => base.select().from(actividad).orderBy(actividad.cuando, actividad.id),
  };
}

/** Lo que manda el navegador después de ingresar. */
export function conLaCookie({ nombre, valor }: { nombre: string; valor: string }): Headers {
  const headers = new Headers({
    cookie: `${nombre}=${encodeURIComponent(valor)}`,
    'x-ip-del-hosting': '203.0.113.10',
  });
  anotarLaIp(headers, { ...ENTORNO_DE_PRUEBA, ENCABEZADO_IP: 'x-ip-del-hosting' });
  return headers;
}

/** Adelanta o atrasa el reloj de la aplicación. El de la base sigue igual. */
export function ponerElReloj(cuando: Date | string): void {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(cuando) });
  onTestFinished(() => void vi.useRealTimers());
}
