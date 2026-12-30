import type { ClientBase } from 'pg';

export type TablaDeLaBase = { esquema: string; nombre: string };

/** Todas las tablas que hay de verdad en la base, también las internas de las librerías. */
export async function tablasDeLaBase(cliente: ClientBase): Promise<TablaDeLaBase[]> {
  const { rows } = await cliente.query<TablaDeLaBase>(`
    select n.nspname as esquema, c.relname as nombre
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where c.relkind in ('r', 'p')
      and n.nspname not in ('pg_catalog', 'information_schema')
      and n.nspname not like 'pg\\_toast%'
      and n.nspname not like 'pg\\_temp%'
    order by 1, 2
  `);
  return rows;
}
