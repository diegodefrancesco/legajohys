import { createHmac } from 'node:crypto';
import { eq } from 'drizzle-orm';
import type { Quien } from '../actividad/fila';
import type { Base } from '../db/base';
import { configuracion, usuarios } from '../db/tablas';
import type { Entorno } from '../instalacion-de-prueba';
import { leerVariable } from '../variables';

export type Usuario = typeof usuarios.$inferSelect;

/** Cómo se lo nombra en las pantallas y en el registro. */
export function nombreEntero({ nombre, apellido }: Pick<Usuario, 'nombre' | 'apellido'>): string {
  return `${nombre} ${apellido}`;
}

/** El usuario, como lo lleva una línea del registro de actividad. */
export function quienEs(usuario: Usuario): Extract<Quien, { autor: 'usuario' }> {
  return { autor: 'usuario', id: usuario.id, nombre: nombreEntero(usuario) };
}

export async function usuarioDelCorreo(base: Base, correo: string): Promise<Usuario | undefined> {
  const [usuario] = await base.select().from(usuarios).where(eq(usuarios.correo, correo));
  return usuario;
}

/** Si ya se hizo el primer acceso. */
export async function hayUsuarios(base: Base): Promise<boolean> {
  return (await base.select({ id: usuarios.id }).from(usuarios).limit(1)).length > 0;
}

/** El nombre de la consultora. Antes del primer acceso no hay. */
export async function nombreDeLaConsultora(base: Base): Promise<string | undefined> {
  const [fila] = await base.select().from(configuracion);
  return fila?.consultora;
}

/**
 * Para contar los errores sobre un correo que no es de nadie, sin guardarlo. Lleva la clave de la
 * instalación: sin ella, probando correos se podría averiguar cuál era.
 */
export function huellaDelCorreo(correo: string, entorno: Entorno): string {
  return `correo ${createHmac('sha256', leerVariable('BETTER_AUTH_SECRET', entorno)).update(correo).digest('hex')}`;
}
