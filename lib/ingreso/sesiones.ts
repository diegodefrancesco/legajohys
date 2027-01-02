import { and, eq, lte, ne } from 'drizzle-orm';
import type { Quien } from '../actividad/fila';
import { type Base, obtenerBase } from '../db/base';
import { alDespertar } from '../db/conexion';
import { sesiones } from '../db/tablas';
import type { Entorno } from '../instalacion-de-prueba';
import { type Origen, origenDelPedido } from '../pedido/origen';
import { sinContarDatos } from './falla';
import { DURA_COMO_MAXIMO, duraSinUso, herramienta } from './herramienta';
import { quienEs, type Usuario } from './usuarios';

/** Cada cuánto se anota que una sesión se usó: así mirar pantallas no escribe en la base. */
const CADA_CUANTO = 60 * 60_000;

/** Quién está adentro. `quien` y `origen` van tal cual al registro de actividad. */
export type Ingresado = {
  usuario: Usuario;
  sesion: string;
  quien: Extract<Quien, { autor: 'usuario' }>;
  origen: Origen;
};

/** Quién mandó un pedido, según su cookie. Si la sesión no está o venció, nadie. */
export async function leerSesion(
  headers: Headers,
  { base = obtenerBase(), entorno = process.env }: { base?: Base; entorno?: Entorno } = {},
): Promise<Ingresado | undefined> {
  return sinContarDatos(async () => {
    const leida = await alDespertar(() =>
      herramienta(base, { entorno }).api.getSession({ headers }),
    );
    if (!leida) return undefined;
    const { session, user } = leida;
    const ahora = Date.now();
    const tope = session.createdAt.getTime() + DURA_COMO_MAXIMO * 1000;
    if (ahora >= tope) return undefined;

    if (ahora - session.updatedAt.getTime() >= CADA_CUANTO) {
      await base
        .update(sesiones)
        .set({
          ultimoUso: new Date(ahora),
          vence: new Date(Math.min(ahora + duraSinUso(session.queda) * 1000, tope)),
        })
        // Entre varias pantallas a la vez, escribe una.
        .where(
          and(eq(sesiones.id, session.id), lte(sesiones.ultimoUso, new Date(ahora - CADA_CUANTO))),
        );
    }
    const usuario: Usuario = {
      id: user.id,
      nombre: user.name,
      apellido: user.apellido,
      correo: user.email,
      rol: user.rol as Usuario['rol'],
    };
    return {
      usuario,
      sesion: session.id,
      quien: quienEs(usuario),
      origen: origenDelPedido(headers, entorno),
    };
  });
}

/** Cierra una sesión. Lo que haya quedado guardado en el navegador no sirve más. */
export async function cerrarSesion(sesion: string, base: Base = obtenerBase()): Promise<void> {
  await sinContarDatos(() => base.delete(sesiones).where(eq(sesiones.id, sesion)).execute());
}

/** Cierra todas las de un usuario, o todas menos una. */
export async function cerrarSesiones(
  usuario: string,
  { menos }: { menos?: string } = {},
  base: Base = obtenerBase(),
): Promise<void> {
  await base
    .delete(sesiones)
    .where(and(eq(sesiones.usuarioId, usuario), menos ? ne(sesiones.id, menos) : undefined));
}
