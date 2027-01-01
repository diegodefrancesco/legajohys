import { sql } from 'drizzle-orm';
import { type Base, obtenerBase } from '../db/base';
import { actividad } from '../db/tablas';
import { type AccionDeBloqueo, accionDe } from './acciones';
import { sinContarQue } from './anotar';
import { comienzoDeLaFila, type Donde, type QuienYDesdeDonde } from './fila';

/**
 * Suma un intento a la línea de un bloqueo. El primero la crea y los demás suman, también si
 * llegan a la vez. Así nadie llena la base desde afuera, con líneas que no se pueden borrar.
 */
export async function sumarIntento(
  {
    bloqueo,
    accion,
    empresa,
    lugar,
    ...contexto
  }: QuienYDesdeDonde &
    Donde & {
      /** El identificador de este bloqueo. Cada bloqueo nuevo lleva otro, y su propia línea. */
      bloqueo: string;
      accion: AccionDeBloqueo;
    },
  base: Base = obtenerBase(),
): Promise<void> {
  const fila = comienzoDeLaFila(accion, contexto, { empresa, lugar });
  if (!accionDe(accion)?.bloqueo) throw new Error(`«${accion}» no es la línea de un bloqueo.`);
  await sinContarQue(() =>
    base
      .insert(actividad)
      .values({ ...fila, intentos: 1, ultimoIntento: sql`now()`, pedido: bloqueo, orden: 0 })
      .onConflictDoUpdate({
        target: [actividad.pedido, actividad.orden],
        set: {
          intentos: sql`${actividad.intentos} + 1`,
          // Entre varios a la vez, el que llegó antes puede guardarse después.
          ultimoIntento: sql`greatest(${actividad.ultimoIntento}, excluded.ultimo_intento)`,
        },
      }),
  );
}
