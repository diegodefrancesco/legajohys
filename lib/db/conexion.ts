import { setTimeout as esperar } from 'node:timers/promises';
import { Client, Pool } from 'pg';
import type { Entorno } from '../instalacion-de-prueba';

/**
 * Un problema con la base, contado para quien instala. Su mensaje nunca lleva la dirección,
 * la clave ni datos guardados, así que se puede mostrar en el registro de una publicación.
 */
export class ErrorDeLaBase extends Error {
  override name = 'ErrorDeLaBase';
}

/** Lee la dirección de la base. Si falta o está mal, dice qué variable revisar. */
export function leerDireccion(entorno: Entorno = process.env): string {
  const direccion = entorno.DATABASE_URL?.trim();
  if (!direccion) {
    throw new ErrorDeLaBase(
      'Falta la variable DATABASE_URL, con la dirección de la base de datos.',
    );
  }
  const protocolo = URL.canParse(direccion) ? new URL(direccion).protocol : '';
  if (protocolo !== 'postgresql:' && protocolo !== 'postgres:') {
    throw new ErrorDeLaBase(
      'La variable DATABASE_URL está mal escrita. Tiene que empezar con postgresql:// y estar completa.',
    );
  }
  return conModoClaro(direccion);
}

/**
 * Con estos modos, `pg` ya comprueba el certificado, igual que con `verify-full`, pero avisa en
 * inglés que en otra versión va a dejar de hacerlo. Escribirlo evita las dos cosas.
 */
function conModoClaro(direccion: string): string {
  const opciones = new URL(direccion).searchParams;
  const equivale = ['prefer', 'require', 'verify-ca'].includes(opciones.get('sslmode') ?? '');
  if (!equivale || opciones.has('uselibpqcompat')) return direccion;
  return direccion.replace(/([?&]sslmode=)[^&#]*/, '$1verify-full');
}

export function codigoDe(error: unknown): string {
  if (typeof error !== 'object' || error === null) return '';
  if ('code' in error && typeof error.code === 'string') return error.code;
  // Al probar varias direcciones de red, Node junta los errores en uno solo.
  if (error instanceof AggregateError) return codigoDe(error.errors[0]);
  return 'cause' in error ? codigoDe(error.cause) : '';
}

const SIN_PERMISO = new Set(['28000', '28P01']);
const NO_EXISTE_LA_BASE = '3D000';
const NO_SE_ENCUENTRA = 'ENOTFOUND';

/** Lo que no se arregla esperando: la dirección o la clave están mal, o a la base le falta algo. */
function esperarNoSirve(codigo: string): boolean {
  return (
    SIN_PERMISO.has(codigo) ||
    codigo === NO_EXISTE_LA_BASE ||
    codigo === NO_SE_ENCUENTRA ||
    // Falta una tabla o una columna.
    codigo.startsWith('42')
  );
}

/** Cuenta por qué no se pudo entrar a la base, sin repetir el mensaje original. */
export function explicarConexion(error: unknown): ErrorDeLaBase {
  if (error instanceof ErrorDeLaBase) return error;
  const codigo = codigoDe(error);
  const detalle = codigo ? ` (código ${codigo})` : '';
  if (SIN_PERMISO.has(codigo)) {
    return new ErrorDeLaBase(
      `La base rechazó el usuario o la contraseña. Revisá la variable DATABASE_URL${detalle}.`,
    );
  }
  if (codigo === NO_EXISTE_LA_BASE) {
    return new ErrorDeLaBase(
      `El servidor responde, pero esa base no existe. Revisá la variable DATABASE_URL${detalle}.`,
    );
  }
  if (codigo === NO_SE_ENCUENTRA) {
    return new ErrorDeLaBase(
      `No se encuentra el servidor de la base. Revisá la variable DATABASE_URL${detalle}.`,
    );
  }
  return new ErrorDeLaBase(
    `La base no responde. Fijate que esté prendida y revisá la variable DATABASE_URL${detalle}.`,
  );
}

/**
 * Prueba hasta que sale bien o se acaba el tiempo. Los planes gratis duermen la base cuando
 * nadie la usa, y despertarla tarda unos segundos.
 */
export async function esperarLaBase<T>(
  intento: () => Promise<T>,
  { esperaMaxima }: { esperaMaxima: number },
): Promise<T> {
  const limite = Date.now() + esperaMaxima;
  for (;;) {
    try {
      return await intento();
    } catch (error) {
      if (esperarNoSirve(codigoDe(error)) || Date.now() + 500 >= limite) throw error;
      await esperar(500);
    }
  }
}

/**
 * La primera consulta de una visita, que puede encontrar la base dormida. Solo para leer: si se
 * corta por la mitad, se hace otra vez.
 */
export function alDespertar<T>(leer: () => Promise<T>): Promise<T> {
  return esperarLaBase(leer, { esperaMaxima: 8_000 });
}

/** Abre una conexión para un comando. Quien la pide la tiene que cerrar. */
export async function conectar(
  direccion: string,
  { esperaMaxima = 60_000 }: { esperaMaxima?: number } = {},
): Promise<Client> {
  try {
    return await esperarLaBase(
      async () => {
        const cliente = new Client({
          connectionString: direccion,
          connectionTimeoutMillis: Math.min(15_000, esperaMaxima),
          application_name: 'legajohys',
        });
        // Si la conexión se corta sin que haya un pedido en curso, falla el pedido siguiente.
        cliente.on('error', () => {});
        try {
          await cliente.connect();
        } catch (error) {
          await cliente.end().catch(() => {});
          throw error;
        }
        return cliente;
      },
      { esperaMaxima },
    );
  } catch (error) {
    throw explicarConexion(error);
  }
}

export function crearPool(direccion: string): Pool {
  const pool = new Pool({
    connectionString: direccion,
    // El hosting puede abrir muchas copias del servidor, y la base admite unas 100 conexiones
    // entre todas: cada copia usa pocas y las suelta enseguida.
    max: 3,
    idleTimeoutMillis: 5_000,
    connectionTimeoutMillis: 5_000,
    allowExitOnIdle: true,
    application_name: 'legajohys',
  });
  // Al dormirse, la base corta las conexiones libres. No es una falla: se abre otra.
  pool.on('error', () => {});
  return pool;
}

const guardado = globalThis as typeof globalThis & { poolDeLegajo?: Pool };

/** Las conexiones de la aplicación: las mismas para todos los pedidos de esta copia. */
export function obtenerPool(): Pool {
  guardado.poolDeLegajo ??= crearPool(leerDireccion());
  return guardado.poolDeLegajo;
}
