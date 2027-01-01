import type { FilaNueva } from '../db/tablas/actividad';
import { nuevoId } from '../id';
import type { Origen } from '../pedido/origen';
import {
  type AccionComun,
  accionDe,
  type CodigoDeAccion,
  type DatosDe,
  datosParaGuardar,
  type LlevaCosa,
} from './acciones';
import { type Cambio, cambiosParaGuardar } from './cambios';
import { type Cosa, nombreDeLaCosa } from './cosas';

/** El más largo que entra en un motivo. La pantalla que lo pide no deja pasarse. */
export const LETRAS_DEL_MOTIVO = 500;

type ConNombre = { id: string; nombre: string };

/** Quién lo hizo: un usuario, LegajoHYS o alguien que no ingresó. */
export type Quien =
  | { autor: 'usuario'; id: string; nombre: string }
  | { autor: 'sistema' }
  | { autor: 'sin-usuario' };

export type QuienYDesdeDonde = {
  quien: Quien;
  /** Sale de `origenDelPedido`. Lo que hace sola la aplicación no lo tiene. */
  origen?: Origen;
};

export type Donde = { empresa?: ConNombre; lugar?: ConNombre };

/** Qué pasó. Según la acción, pide sobre qué fue y sus datos propios. */
export type Anotacion = {
  [A in AccionComun]: {
    accion: A;
    cambios?: readonly Cambio[];
    /** El que pidió la pantalla. Se guarda entero. */
    motivo?: string;
    /** Quién había cargado o empezado lo que se borró, anuló, descartó o devolvió. */
    deQuien?: ConNombre;
  } & Donde &
    (LlevaCosa<A> extends true ? { cosa: Cosa } : { cosa?: never }) &
    (DatosDe<A> extends undefined ? { datos?: never } : { datos: DatosDe<A> });
}[AccionComun];

/** Lo que tienen todas las filas: qué se hizo, quién, desde dónde y de qué empresa es. */
export function comienzoDeLaFila(
  accion: CodigoDeAccion,
  { quien, origen }: QuienYDesdeDonde,
  { empresa, lugar }: Donde,
): FilaNueva {
  const declarada = accionDe(accion);
  if (!declarada) throw new Error('Esa acción no está en la lista del registro de actividad.');
  if (lugar && !empresa) throw new Error('Un lugar se anota con su empresa.');
  return {
    id: nuevoId(),
    clase: declarada.clase,
    accion,
    autor: quien.autor,
    usuarioId: quien.autor === 'usuario' ? quien.id : null,
    usuarioNombre: quien.autor === 'usuario' ? quien.nombre : null,
    empresaId: empresa?.id ?? null,
    empresaNombre: empresa?.nombre ?? null,
    lugarId: lugar?.id ?? null,
    lugarNombre: lugar?.nombre ?? null,
    esFirma: declarada.firma ?? false,
    ip: origen?.ip ?? null,
    navegador: origen?.navegador ?? null,
    sistema: origen?.sistema ?? null,
  };
}

/** Arma la fila de una anotación. Toma solo lo que corresponde, y si algo sobra, falla. */
export function armarFila(contexto: QuienYDesdeDonde, anotacion: Anotacion): FilaNueva {
  const { accion, cosa, cambios = [], motivo, deQuien, datos } = anotacion;
  const fila = comienzoDeLaFila(accion, contexto, anotacion);
  const { frase, bloqueo } = accionDe(accion)!;
  if (bloqueo) throw new Error('La línea de un bloqueo se anota con «sumarIntento».');
  if (frase.includes('{cosa}') !== (cosa !== undefined)) {
    throw new Error(`A la acción «${accion}» le falta o le sobra sobre qué se hizo.`);
  }
  if (motivo !== undefined && [...motivo].length > LETRAS_DEL_MOTIVO) {
    throw new Error(`El motivo tiene más de ${LETRAS_DEL_MOTIVO} letras.`);
  }
  return {
    ...fila,
    cosa: cosa?.clase ?? null,
    cosaId: cosa?.id ?? null,
    cosaNombre: cosa ? nombreDeLaCosa(cosa) : null,
    cambios: cambiosParaGuardar(cambios),
    motivo: motivo?.trim() ? motivo : null,
    deQuienId: deQuien?.id ?? null,
    deQuienNombre: deQuien?.nombre ?? null,
    datos: datosParaGuardar(accion, datos),
  };
}
