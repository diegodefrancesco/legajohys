import { hashPassword, verifyPassword } from 'better-auth/crypto';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { parseSetCookieHeader } from 'better-auth/cookies';
import { betterAuth } from 'better-auth/minimal';
import type { Base } from '../db/base';
import { claves, enlaces, sesiones, usuarios } from '../db/tablas';
import { nuevoId } from '../id';
import type { Entorno } from '../instalacion-de-prueba';
import type { Origen } from '../pedido/origen';
import { direccionDelSitio, leerVariable } from '../variables';
import { MAXIMO } from './contrasena';

const MINUTO = 60;
const HORA = 60 * MINUTO;
const DIA = 24 * HORA;

/**
 * Una sesión sin uso. Si no se pidió que quede, mucho menos: el navegador la tendría que olvidar al
 * cerrarse, pero un celular puede seguir abierto por detrás.
 */
export const duraSinUso = (queda: boolean) => (queda ? 7 * DIA : 12 * HORA);
/** Una sesión, aunque se use todos los días. También la cookie, si se pidió no cerrarla. */
export const DURA_COMO_MAXIMO = 30 * DIA;

/** Guarda una clave de forma que se la puede reconocer, pero no leer. */
export const guardarClave = hashPassword;
export const esLaClave = (guardada: string, escrita: string) =>
  verifyPassword({ hash: guardada, password: escrita });

/** La cookie que recuerda la sesión. Sin https, en la propia computadora, no puede ser segura. */
export function cookieDeSesion(entorno: Entorno) {
  const segura = direccionDelSitio(entorno).startsWith('https:');
  return {
    // Con ese comienzo, el navegador no deja que la ponga un subdominio.
    nombre: segura ? '__Host-sesion' : 'sesion',
    opciones: { httpOnly: true, secure: segura, sameSite: 'lax', path: '/' } as const,
  };
}

/**
 * La herramienta que guarda las contraseñas y las sesiones. Se arma para cada operación, adentro
 * de la misma transacción que la anota. Sus direcciones no se abren: se usa solo desde acá, para
 * que nada se saltee el límite de intentos.
 */
export function herramienta(
  base: Base,
  {
    entorno = process.env,
    origen,
    queda = false,
  }: { entorno?: Entorno; origen?: Origen; queda?: boolean } = {},
) {
  const { nombre, opciones } = cookieDeSesion(entorno);
  return betterAuth({
    baseURL: direccionDelSitio(entorno),
    secret: leerVariable('BETTER_AUTH_SECRET', entorno),
    database: drizzleAdapter(base, {
      provider: 'pg',
      schema: { usuarios, claves, sesiones, enlaces },
    }),
    user: {
      modelName: 'usuarios',
      fields: { name: 'nombre', email: 'correo' },
      additionalFields: {
        apellido: { type: 'string', required: true, input: false },
        rol: { type: 'string', required: true, input: false },
      },
    },
    account: {
      modelName: 'claves',
      fields: {
        userId: 'usuarioId',
        accountId: 'cuenta',
        providerId: 'proveedor',
        password: 'contrasena',
        createdAt: 'creada',
        updatedAt: 'cambiada',
      },
    },
    session: {
      modelName: 'sesiones',
      fields: {
        userId: 'usuarioId',
        ipAddress: 'ip',
        userAgent: 'aparato',
        createdAt: 'ingreso',
        updatedAt: 'ultimoUso',
        expiresAt: 'vence',
      },
      additionalFields: { queda: { type: 'boolean', required: true, input: false } },
      expiresIn: duraSinUso(queda),
      // El uso lo anota LegajoHYS, que además cuida los 30 días.
      disableSessionRefresh: true,
    },
    verification: {
      modelName: 'enlaces',
      fields: {
        identifier: 'huella',
        value: 'usuarioId',
        expiresAt: 'vence',
        createdAt: 'creado',
        updatedAt: 'cambiado',
      },
      storeIdentifier: 'hashed',
      disableCleanup: true,
    },
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      maxPasswordLength: MAXIMO,
      resetPasswordTokenExpiresIn: HORA,
      revokeSessionsOnPasswordReset: true,
      password: {
        hash: guardarClave,
        verify: ({ hash, password }) => esLaClave(hash, password),
      },
    },
    databaseHooks: {
      session: {
        create: {
          // De dónde se entró, resumido: nunca el texto entero que manda el aparato.
          before: async (sesion) => ({
            data: {
              ...sesion,
              queda,
              ipAddress: origen?.ip ?? null,
              userAgent: [origen?.navegador, origen?.sistema].filter(Boolean).join(' en ') || null,
            },
          }),
        },
      },
    },
    advanced: {
      cookies: { session_token: { name: nombre, attributes: opciones } },
      useSecureCookies: false,
      database: { generateId: () => nuevoId(), validateSchema: false },
    },
    // El límite es el propio, que cuenta en la base. Y nada de esto sale de la instalación.
    rateLimit: { enabled: false },
    telemetry: { enabled: false },
    // Lo que tenga que saberse llega como error, sin datos de nadie.
    logger: { disabled: true },
  });
}

/** Lo que hay que entregarle al navegador para que recuerde la sesión. */
export type CookieDeSesion = {
  nombre: string;
  valor: string;
  opciones: ReturnType<typeof cookieDeSesion>['opciones'] & { maxAge?: number };
};

/**
 * Comprueba el correo y la contraseña, y abre una sesión. Si alguno no es, no devuelve nada, y
 * tarda lo mismo en los dos casos.
 *
 * Si no se pidió que `queda`, el navegador la olvida al cerrarse.
 */
export async function abrirSesion(
  base: Base,
  { correo, contrasena }: { correo: string; contrasena: string },
  contexto: { entorno?: Entorno; origen?: Origen; queda?: boolean },
): Promise<CookieDeSesion | undefined> {
  const { entorno = process.env, queda } = contexto;
  const { nombre, opciones } = cookieDeSesion(entorno);
  try {
    const { headers } = await herramienta(base, contexto).api.signInEmail({
      body: { email: correo, password: contrasena },
      returnHeaders: true,
    });
    const puesta = parseSetCookieHeader(headers.get('set-cookie') ?? '').get(nombre);
    if (!puesta) throw new Error('La herramienta no abrió la sesión.');
    const dura = queda ? { maxAge: DURA_COMO_MAXIMO } : {};
    return { nombre, valor: puesta.value, opciones: { ...opciones, ...dura } };
  } catch (error) {
    if (esRechazo(error)) return undefined;
    throw error;
  }
}

/** La contraseña o el correo no son, y no una falla. */
function esRechazo(error: unknown): boolean {
  return error instanceof Error && 'status' in error && error.status === 'UNAUTHORIZED';
}
