import { sql } from 'drizzle-orm';
import { type Base, obtenerBase } from '../db/base';
import { actividad } from '../db/tablas';
import { type AccionDeBloqueo, accionDe } from './acciones';
import { sinContarQue } from './anotar';
import { type Cosa, nombreDeLaCosa } from './cosas';
import { comienzoDeLaFila, type Donde, type QuienYDesdeDonde } from './fila';

/**
 * Suma un intento a una línea que los junta. El primero la crea y los demás suman, también si
 * llegan a la vez. Así nadie llena la base desde afuera, con líneas que no se pueden borrar.
 */
export async function sumarIntento(
  {
    bloqueo,
    accion,
    cosa,
    empresa,
    lugar,
    ...contexto
  }: QuienYDesdeDonde &
    Donde & {
      /** El identificador de la línea. Con otro, se empieza otra. */
      bloqueo: string;
      accion: AccionDeBloqueo;
      /** Sobre qué usuario, si la acción lo dice. */
      cosa?: Cosa;
    },
  base: Base = obtenerBase(),
): Promise<void> {
  const fila = comienzoDeLaFila(accion, contexto, { empresa, lugar });
  const declarada = accionDe(accion);
  if (!declarada?.bloqueo) throw new Error(`«${accion}» no es una línea que junta intentos.`);
  if (declarada.frase.includes('{cosa}') !== (cosa !== undefined)) {
    throw new Error(`A la acción «${accion}» le falta o le sobra sobre qué se hizo.`);
  }
  await sinContarQue(() =>
    base
      .insert(actividad)
      .values({
        ...fila,
        cosa: cosa?.clase ?? null,
        cosaId: cosa?.id ?? null,
        cosaNombre: cosa ? nombreDeLaCosa(cosa) : null,
        intentos: 1,
        ultimoIntento: sql`now()`,
        pedido: bloqueo,
        orden: 0,
      })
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
