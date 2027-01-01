'use server';

import { cookies } from 'next/headers';
import { cookieDeSesion } from './herramienta';
import { pedirUsuario } from './quien-es';
import { cerrarSesion } from './sesiones';

/** Cierra la sesión de quien lo pide, solo la de este aparato. */
export async function salir(): Promise<void> {
  const { sesion } = await pedirUsuario();
  await cerrarSesion(sesion);
  const { nombre, opciones } = cookieDeSesion(process.env);
  (await cookies()).set(nombre, '', { ...opciones, maxAge: 0 });
}
