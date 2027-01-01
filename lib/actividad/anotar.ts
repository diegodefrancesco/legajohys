import { type Base, obtenerBase } from '../db/base';
import { codigoDe } from '../db/conexion';
import { actividad } from '../db/tablas';
import { type Anotacion, armarFila, type QuienYDesdeDonde } from './fila';

/** No se pudo anotar. No lleva qué se quería anotar: puede terminar en el registro del hosting. */
export class ErrorAlAnotar extends Error {
  override name = 'ErrorAlAnotar';
}

export type Hecho<Resultado> = {
  /** Lo que pasó. Si no cambió nada, `'nada'`, y no se anota. */
  anotar: Anotacion | readonly Anotacion[] | 'nada';
  resultado: Resultado;
};

/**
 * Hace un cambio y lo anota, todo junto: si algo falla, no queda ninguno de los dos. Todo lo que
 * cambia datos pasa por acá.
 *
 * Para que un pedido repetido no se anote dos veces, lo que se crea trae su identificador de la
 * pantalla: la segunda vez el cambio no hace nada, y devuelve `'nada'`.
 */
export async function conRegistro<Resultado>(
  contexto: QuienYDesdeDonde,
  hacer: (base: Base) => Promise<Hecho<Resultado>>,
  base: Base = obtenerBase(),
): Promise<Resultado> {
  return base.transaction(async (operacion) => {
    const { anotar: pasado, resultado } = await hacer(operacion);
    if (pasado !== 'nada') await guardar(operacion, contexto, [pasado].flat());
    return resultado;
  });
}

/**
 * Anota algo que no cambia datos, como un ingreso, una descarga o un acceso negado. Con el
 * identificador del pedido, repetirlo no anota dos veces.
 */
export async function anotar(
  contexto: QuienYDesdeDonde & { pedido?: string },
  pasado: Anotacion | readonly Anotacion[],
  base: Base = obtenerBase(),
): Promise<void> {
  await guardar(base, contexto, [pasado].flat(), contexto.pedido);
}

async function guardar(
  base: Base,
  contexto: QuienYDesdeDonde,
  anotaciones: readonly Anotacion[],
  pedido?: string,
): Promise<void> {
  if (anotaciones.length === 0) {
    throw new ErrorAlAnotar('Falta decir qué se anota. Si no cambió nada, va «nada».');
  }
  const filas = anotaciones.map((una, orden) => ({
    ...armarFila(contexto, una),
    ...(pedido && { pedido, orden }),
  }));
  await sinContarQue(() =>
    base
      .insert(actividad)
      .values(filas)
      .onConflictDoNothing({ target: [actividad.pedido, actividad.orden] }),
  );
}

/** Corre una instrucción del registro. Si falla, el error dice solo el código de la base. */
export async function sinContarQue<T>(instruccion: () => PromiseLike<T>): Promise<T> {
  try {
    return await instruccion();
  } catch (error) {
    const codigo = codigoDe(error);
    throw new ErrorAlAnotar(
      `No se pudo anotar en el registro de actividad${codigo && ` (código ${codigo})`}.`,
    );
  }
}
