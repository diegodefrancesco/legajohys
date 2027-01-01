import { and, count, desc, eq, sql } from 'drizzle-orm';
import { type Base, obtenerBase } from '../db/base';
import { codigoDe, ErrorDeLaBase, esperarLaBase } from '../db/conexion';
import { actividad, type FilaDeActividad } from '../db/tablas';
import { ZONA_HORARIA } from '../fechas';
import { paginaPedida, POR_PAGINA } from '../paginas';
import type { Filtros } from './filtros';
import { LEGAJOHYS, SIN_USUARIO } from './mostrar';

/** Alguien que tiene alguna entrada: cómo se lo pide en el filtro, y su último nombre. */
export type QuienTieneEntradas = { valor: string; texto: string };

export type Busqueda = {
  filas: FilaDeActividad[];
  total: number;
  /** La que se muestra. Si la pedida no existe, es la más cercana. */
  pagina: number;
  quienes: QuienTieneEntradas[];
  /** Los que se usaron: un usuario sin entradas se ignora. */
  filtros: Filtros;
};

/** Una página del registro, lo más nuevo arriba. Son tres consultas. */
export async function buscarActividad(
  { filtros, pagina }: { filtros: Filtros; pagina?: string | string[] },
  base?: Base,
): Promise<Busqueda> {
  try {
    // La base de un plan gratis puede estar dormida: se espera a que despierte.
    return await esperarLaBase(() => buscar(base ?? obtenerBase(), filtros, pagina), {
      esperaMaxima: 8_000,
    });
  } catch (error) {
    // El original puede llevar la dirección de la base o lo que se buscaba.
    const codigo = codigoDe(error);
    throw new ErrorDeLaBase(
      `No se pudo leer el registro de actividad${codigo && ` (código ${codigo})`}.`,
    );
  }
}

async function buscar(
  base: Base,
  pedidos: Filtros,
  pagina: string | string[] | undefined,
): Promise<Busqueda> {
  const quienes = await quienesTienenEntradas(base);
  const conocido = quienes.some(({ valor }) => valor === pedidos.quien);
  const filtros = { ...pedidos, quien: conocido ? pedidos.quien : undefined };
  const cumplen = condicion(filtros);

  const [{ total } = { total: 0 }] = await base
    .select({ total: count() })
    .from(actividad)
    .where(cumplen);
  const cual = paginaPedida(pagina, total);
  const filas = await base
    .select()
    .from(actividad)
    .where(cumplen)
    .orderBy(desc(actividad.cuando), desc(actividad.id))
    .limit(POR_PAGINA)
    .offset((cual - 1) * POR_PAGINA);
  return { filas, total, pagina: cual, quienes, filtros };
}

/** Cada día va de las 0 a las 24 en la zona horaria de la instalación. */
function condicion({ desde, hasta, quien, clase }: Filtros) {
  const comienzo = (dia: string, sumar = 0) =>
    sql`(${dia}::date + ${sumar}::integer)::timestamp at time zone ${ZONA_HORARIA}`;
  return and(
    desde ? sql`${actividad.cuando} >= ${comienzo(desde)}` : undefined,
    hasta ? sql`${actividad.cuando} < ${comienzo(hasta, 1)}` : undefined,
    clase ? eq(actividad.clase, clase) : undefined,
    quien ? deQuien(quien) : undefined,
  );
}

function deQuien(quien: string) {
  if (quien === 'sistema' || quien === 'sin-usuario') return eq(actividad.autor, quien);
  return and(eq(actividad.autor, 'usuario'), eq(actividad.usuarioId, quien));
}

/** Primero los usuarios, por orden alfabético; al final, LegajoHYS y «Sin usuario». */
async function quienesTienenEntradas(base: Base): Promise<QuienTieneEntradas[]> {
  const filas = await base
    .selectDistinctOn([actividad.autor, actividad.usuarioId], {
      autor: actividad.autor,
      id: actividad.usuarioId,
      nombre: actividad.usuarioNombre,
    })
    .from(actividad)
    .orderBy(actividad.autor, actividad.usuarioId, desc(actividad.cuando), desc(actividad.id));
  const hay = (autor: string) => filas.some((fila) => fila.autor === autor);
  return [
    ...filas
      .flatMap(({ id, nombre }) => (id && nombre ? [{ valor: id, texto: nombre }] : []))
      .sort((a, b) => a.texto.localeCompare(b.texto, 'es')),
    ...(hay('sistema') ? [{ valor: 'sistema', texto: LEGAJOHYS }] : []),
    ...(hay('sin-usuario') ? [{ valor: 'sin-usuario', texto: SIN_USUARIO }] : []),
  ];
}
