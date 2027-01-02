import { sql } from 'drizzle-orm';
import { anotar } from '../actividad/anotar';
import { sumarIntento } from '../actividad/intentos';
import type { Base } from '../db/base';
import { lineasDeIntentos } from '../db/tablas';
import { finDelDia } from '../fechas';
import { nuevoId } from '../id';
import type { Origen } from '../pedido/origen';

/** Los que se anotan uno por uno en una hora. Los demás van juntos, en una línea. */
const DE_A_UNO = 5;
const HORA = 60 * 60_000;

/**
 * Anota un intento de ingresar que no entró. Los repetidos se juntan: si no, cualquiera podría
 * llenar desde afuera un registro que no se puede borrar.
 *
 * - Sobre un usuario, los primeros de cada hora van con una línea cada uno.
 * - Con datos que no son de nadie, van todos en una línea por día. Lo que se escribió no se guarda:
 *   podría ser el dato de otra persona.
 */
export async function anotarIntento(
  base: Base,
  {
    usuario,
    origen,
    pedido,
  }: { usuario?: { id: string; nombre: string }; origen: Origen; pedido: string },
): Promise<void> {
  const ahora = new Date();
  const empieza = {
    sobre: usuario?.id ?? 'nadie',
    linea: nuevoId(),
    intentos: 1,
    vence: usuario ? new Date(ahora.getTime() + HORA) : finDelDia(ahora),
  };
  const sigue = sql`${lineasDeIntentos.vence} > ${ahora.toISOString()}::timestamptz`;
  const [linea] = await base
    .insert(lineasDeIntentos)
    .values(empieza)
    .onConflictDoUpdate({
      target: lineasDeIntentos.sobre,
      set: {
        linea: sql`case when ${sigue} then ${lineasDeIntentos.linea} else excluded.linea end`,
        intentos: sql`case when ${sigue} then ${lineasDeIntentos.intentos} + 1 else 1 end`,
        vence: sql`case when ${sigue} then ${lineasDeIntentos.vence} else excluded.vence end`,
      },
    })
    .returning();
  const { linea: bloqueo, intentos } = linea!;

  const quien = { autor: 'sin-usuario' } as const;
  if (!usuario) {
    return sumarIntento({ bloqueo, accion: 'ingresos-fallidos-de-nadie', quien, origen }, base);
  }
  const cosa = { clase: 'usuario', ...usuario } as const;
  return intentos <= DE_A_UNO
    ? anotar({ quien, origen, pedido }, { accion: 'ingreso-fallido-de-un-usuario', cosa }, base)
    : sumarIntento(
        { bloqueo, accion: 'ingresos-fallidos-de-un-usuario', cosa, quien, origen },
        base,
      );
}
