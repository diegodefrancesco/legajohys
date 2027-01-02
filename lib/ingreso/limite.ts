import { setTimeout as esperar } from 'node:timers/promises';
import { and, eq, inArray, sql } from 'drizzle-orm';
import { type Base, obtenerBase } from '../db/base';
import { frenos, intentos } from '../db/tablas';
import { esperarTurno } from '../db/turno';
import { conexionDe } from './conexion';
import { limpiarLoVencido } from './limpieza';

const MINUTO = 60_000;
const HORA = 60 * MINUTO;

/** Los errores que puede tener una conexión antes de esperar, y cuánto espera. */
const POR_CONEXION = 5;
const ESPERA = 5 * MINUTO;
/** Los que puede haber en una hora sobre un mismo usuario, vengan de donde vengan. */
const SOBRE_UNO = 100;
/** Un intento que no terminó en este tiempo se cortó por la mitad, y no ocupa lugar. */
const SE_CORTO = MINUTO;
/** Cuánto se espera un lugar cuando están todos ocupados por otros que todavía se comprueban. */
const ESPERA_DEL_LUGAR = 8_000;

export type Intento = {
  /** El identificador que pone la pantalla. El mismo pedido no se comprueba ni cuenta dos veces. */
  pedido: string;
  /** Sobre qué se cuenta: un usuario, la huella de un correo o una pantalla. Nunca un correo. */
  sobre: string;
  ip: string | null;
};

export type ConLimite<T> =
  | { estado: 'bien'; resultado: T }
  | { estado: 'mal' }
  /** No se comprobó: hay que esperar hasta ese momento. */
  | { estado: 'espera'; hasta: Date }
  /** Ya se había comprobado, y era la buena. */
  | { estado: 'repetido' };

/**
 * Comprueba una clave, con los dos límites. Toda pantalla donde se escribe una pasa por acá.
 *
 * El lugar se ocupa antes de comprobar: si se contara después, muchos a la vez pasarían todos.
 * Lo que hace `comprobar` y la cuenta se guardan juntos, o no se guarda nada.
 */
export async function conLimite<T>(
  intento: Intento,
  {
    comprobar,
    anotarElFallido = async () => {},
  }: {
    comprobar: (base: Base) => Promise<{ buena: true; resultado: T } | { buena: false }>;
    /** Lo que queda en el registro de uno que no entró, también si no se llegó a comprobar. */
    anotarElFallido?: (base: Base) => Promise<void>;
  },
  base: Base = obtenerBase(),
): Promise<ConLimite<T>> {
  const conexion = conexionDe(intento.ip);
  const lugar = await conseguirLugar(base, { ...intento, conexion });
  if (lugar !== 'ocupado') {
    if (lugar.estado === 'espera') await base.transaction(anotarElFallido);
    return lugar;
  }

  let respuesta: ConLimite<T>;
  try {
    respuesta = await base.transaction(async (operacion) => {
      const comprobado = await comprobar(operacion);
      await operacion
        .update(intentos)
        .set({ estado: comprobado.buena ? 'bien' : 'error' })
        .where(eq(intentos.pedido, intento.pedido));
      if (comprobado.buena) return { estado: 'bien', resultado: comprobado.resultado };
      if (conexion) await sumarError(operacion, conexion);
      await anotarElFallido(operacion);
      return { estado: 'mal' };
    });
  } catch (error) {
    // Una falla no es un error de la clave: deja el lugar, y el mismo pedido puede volver.
    await base
      .delete(intentos)
      .where(eq(intentos.pedido, intento.pedido))
      .catch(() => {});
    throw error;
  }
  await limpiarLoVencido(base);
  return respuesta;
}

/** Borra los errores de un usuario, para que pueda entrar en el momento. */
export async function destrabar(base: Base, sobre: string): Promise<void> {
  await base
    .delete(intentos)
    .where(and(eq(intentos.sobre, sobre), inArray(intentos.estado, ['error', 'probando'])));
}

type SinLugar = Exclude<ConLimite<never>, { estado: 'bien' }>;
type Pedido = Omit<Intento, 'ip'> & { conexion: string | null };

async function conseguirLugar(base: Base, pedido: Pedido): Promise<'ocupado' | SinLugar> {
  const limite = Date.now() + ESPERA_DEL_LUGAR;
  for (;;) {
    const respuesta = await base.transaction((operacion) => ocuparLugar(operacion, pedido));
    if (respuesta !== 'lleno') return respuesta;
    if (Date.now() >= limite) return { estado: 'espera', hasta: new Date(Date.now() + MINUTO) };
    await esperar(150);
  }
}

/** De a uno por usuario y por conexión, para que la cuenta sea exacta. */
async function ocuparLugar(
  base: Base,
  { pedido, sobre, conexion }: Pedido,
): Promise<'ocupado' | 'lleno' | SinLugar> {
  await esperarTurno(base, `sobre ${sobre}`);
  if (conexion) await esperarTurno(base, `conexion ${conexion}`);

  const ahora = Date.now();
  const desde = (hace: number) => sql`${new Date(ahora - hace).toISOString()}::timestamptz`;
  const probando = sql`(estado = 'probando' and cuando > ${desde(SE_CORTO)})`;
  const errores = sql`from ${intentos} where sobre = ${sobre} and estado = 'error' and cuando > ${desde(HORA)}`;
  const { rows } = await base.execute<{
    anterior: string | null;
    sobre_errores: number;
    sobre_probando: number;
    conexion_probando: number;
    ultimo_que_cuenta: number | null;
  }>(sql`select
    (select estado from ${intentos} where pedido = ${pedido}) as anterior,
    (select count(*)::integer ${errores}) as sobre_errores,
    (select count(*)::integer from ${intentos} where sobre = ${sobre} and ${probando}) as sobre_probando,
    (select count(*)::integer from ${intentos} where conexion = ${conexion} and ${probando}) as conexion_probando,
    (select (extract(epoch from cuando) * 1000)::float8 ${errores} order by cuando desc offset ${SOBRE_UNO - 1} limit 1) as ultimo_que_cuenta`);
  const cuenta = rows[0]!;

  if (cuenta.anterior) return { estado: cuenta.anterior === 'error' ? 'mal' : 'repetido' };
  const freno = conexion ? await frenoDe(base, conexion) : undefined;
  if (freno?.espera) return { estado: 'espera', hasta: freno.espera };
  if (cuenta.ultimo_que_cuenta !== null) {
    return { estado: 'espera', hasta: new Date(cuenta.ultimo_que_cuenta + HORA) };
  }
  // Los que se están comprobando pueden terminar bien: se espera un instante y se vuelve a mirar.
  if (cuenta.sobre_errores + cuenta.sobre_probando >= SOBRE_UNO) return 'lleno';
  if (conexion && (freno?.errores ?? 0) + cuenta.conexion_probando >= POR_CONEXION) return 'lleno';

  await base
    .insert(intentos)
    .values({ pedido, sobre, conexion, cuando: new Date(ahora), estado: 'probando' });
  return 'ocupado';
}

/** Cuántos errores lleva una conexión y hasta cuándo espera, sin contar lo que ya pasó. */
async function frenoDe(base: Base, conexion: string) {
  const [fila] = await base.select().from(frenos).where(eq(frenos.conexion, conexion));
  const ahora = Date.now();
  if (!fila || fila.ultimo.getTime() <= ahora - HORA) return undefined;
  if (fila.espera && fila.espera.getTime() <= ahora) return undefined;
  return { errores: fila.errores, espera: fila.espera };
}

async function sumarError(base: Base, conexion: string): Promise<void> {
  await esperarTurno(base, `conexion ${conexion}`);
  const antes = await frenoDe(base, conexion);
  const errores = Math.min((antes?.errores ?? 0) + 1, POR_CONEXION);
  const ultimo = new Date();
  // La espera que ya corre no se alarga.
  const espera =
    antes?.espera ?? (errores === POR_CONEXION ? new Date(ultimo.getTime() + ESPERA) : null);
  await base
    .insert(frenos)
    .values({ conexion, errores, ultimo, espera })
    .onConflictDoUpdate({ target: frenos.conexion, set: { errores, ultimo, espera } });
}
