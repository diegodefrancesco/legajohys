import { sql } from 'drizzle-orm';
import { cookies, headers } from 'next/headers';
import { redirect, unstable_rethrow } from 'next/navigation';
import { obtenerBase } from '../db/base';
import { alDespertar } from '../db/conexion';
import type { Respuesta } from '../formulario';
import { nuevoId } from '../id';
import { origenDelPedido } from '../pedido/origen';
import { variablesQueFaltan } from '../variables';
import { type CookieDeSesion, DURA_COMO_MAXIMO } from './herramienta';
import type { Contexto } from './ingresar';
import type { ConLimite } from './limite';

/** Lo que llegó en un campo. Si no llegó, o es un archivo, es como si estuviera vacío. */
export function texto(datos: FormData, campo: string): string {
  const valor = datos.get(campo);
  return typeof valor === 'string' ? valor : '';
}

const ES_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/** El identificador de este envío, y desde dónde llegó. */
export async function contextoDelEnvio(datos: FormData): Promise<Contexto> {
  const pedido = texto(datos, 'pedido');
  return {
    pedido: ES_ID.test(pedido) ? pedido : nuevoId(),
    origen: origenDelPedido(await headers()),
  };
}

/**
 * Hace lo que pide un formulario que se abre sin usuario. Con una variable que falta o está mal no
 * hace nada, aunque lo mande un programa sin abrir la pantalla: el ingreso dice cuál es. Si falla, lo dice arriba del botón: con otra pantalla se
 * perdería lo escrito. El motivo queda en el registro del servidor.
 */
export async function responder<R>(
  hacer: () => Promise<R>,
): Promise<R | Extract<Respuesta, { estado: 'mal' }>> {
  if (variablesQueFaltan().length > 0) redirect('/ingresar');
  try {
    await alDespertar(() => obtenerBase().execute(sql`select 1`));
    return await hacer();
  } catch (error) {
    unstable_rethrow(error);
    console.error(error);
    return { estado: 'mal', mensaje: 'No se pudo completar. Probá de nuevo en un momento.' };
  }
}

/** Lo que contestan igual todas las pantallas con una clave, cuando no se entró. */
export function noEntro(
  respuesta: Exclude<ConLimite<never>, { estado: 'bien' }>,
  mensaje: string,
): Respuesta<never> {
  switch (respuesta.estado) {
    case 'mal':
      return { estado: 'mal', mensaje };
    case 'espera':
      return { estado: 'espera', falta: Math.max(0, respuesta.hasta.getTime() - Date.now()) };
    case 'repetido':
      return { estado: 'mal', mensaje: 'Se cortó en el medio. Tocá el botón otra vez.' };
  }
}

/**
 * Le entrega al navegador la sesión recién abierta. Si no se pidió que quede, la olvida al
 * cerrarse. Cuándo vence lo decide igual la base.
 */
export async function recordarSesion(
  { nombre, valor, opciones }: CookieDeSesion,
  { queda = false }: { queda?: boolean } = {},
): Promise<void> {
  const dura = queda ? { maxAge: DURA_COMO_MAXIMO } : {};
  (await cookies()).set(nombre, valor, { ...opciones, ...dura });
}
