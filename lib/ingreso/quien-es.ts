import { headers } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import type { Consultora } from '@/componentes/marco/tipos';
import { obtenerBase } from '../db/base';
import { alDespertar } from '../db/conexion';
import { PANTALLA_PEDIDA } from '../pedido/pantalla';
import { variablesQueFaltan } from '../variables';
import { type Ingresado, leerSesion } from './sesiones';
import { hayUsuarios, nombreDeLaConsultora } from './usuarios';
import { ingresoParaVolver } from './volver';

/**
 * Quién es. Va primero en toda pantalla y en todo lo que recibe datos: si no hay nadie adentro,
 * de acá no se pasa, y se va al ingreso. Si no se puede comprobar, tampoco.
 */
export async function pedirUsuario(): Promise<Ingresado> {
  // El ingreso dice cuál falta.
  if (variablesQueFaltan().length > 0) redirect('/ingresar');
  const pedido = await headers();
  const ingresado = await leerSesion(pedido);
  if (ingresado) return ingresado;
  if (!(await alDespertar(() => hayUsuarios(obtenerBase())))) redirect('/primer-acceso');
  redirect(ingresoParaVolver(pedido.get(PANTALLA_PEDIDA)));
}

/** Lo mismo, solo para un propietario. Para un colaborador, eso no existe. */
export async function pedirPropietario(): Promise<Ingresado> {
  const ingresado = await pedirUsuario();
  if (ingresado.usuario.rol !== 'propietario') notFound();
  return ingresado;
}

/**
 * Para las pantallas que se abren sin usuario: que LegajoHYS ya esté configurado y tenga su primer
 * propietario. Devuelve la consultora, que va en el pie.
 */
export async function pedirInstalacionLista(): Promise<Consultora | undefined> {
  if (variablesQueFaltan().length > 0) redirect('/ingresar');
  const base = obtenerBase();
  if (!(await alDespertar(() => hayUsuarios(base)))) redirect('/primer-acceso');
  const nombre = await nombreDeLaConsultora(base);
  return nombre === undefined ? undefined : { nombre };
}
