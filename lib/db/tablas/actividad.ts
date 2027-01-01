import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  inet,
  integer,
  jsonb,
  pgTable,
  smallint,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';
import type { CambioGuardado } from '@/lib/actividad/cambios';
import type { Clase } from '@/lib/actividad/clases';
import type { ClaseDeCosa } from '@/lib/actividad/cosas';

/** Un momento, guardado en hora universal. */
const momento = (nombre: string) => timestamp(nombre, { withTimezone: true });

/**
 * El registro de actividad: una fila por cada cosa que pasó. Nombra a usuarios, empresas y
 * lugares sin depender de ellos: si se eliminan, sus filas quedan.
 *
 * La base no deja cambiar ni borrar una fila. Las excepciones están en el cambio que crea esa
 * protección.
 */
export const actividad = pgTable(
  'actividad',
  {
    id: uuid('id').primaryKey(),
    cuando: momento('cuando').notNull().defaultNow(),
    clase: text('clase').$type<Clase>().notNull(),
    accion: text('accion').notNull(),

    autor: text('autor').$type<'usuario' | 'sistema' | 'sin-usuario'>().notNull(),
    usuarioId: uuid('usuario_id'),
    usuarioNombre: text('usuario_nombre'),

    cosa: text('cosa').$type<ClaseDeCosa>(),
    cosaId: uuid('cosa_id'),
    /** El nombre, solo en lo que lo admite. De un documento, su tipo. */
    cosaNombre: text('cosa_nombre'),

    empresaId: uuid('empresa_id'),
    empresaNombre: text('empresa_nombre'),
    lugarId: uuid('lugar_id'),
    lugarNombre: text('lugar_nombre'),

    cambios: jsonb('cambios').$type<readonly CambioGuardado[]>(),
    motivo: text('motivo'),
    /** Quién había cargado o empezado lo que se borró, anuló, descartó o devolvió. */
    deQuienId: uuid('de_quien_id'),
    deQuienNombre: text('de_quien_nombre'),
    /** Lo que declara cada acción, y nada más. */
    datos: jsonb('datos').$type<Readonly<Record<string, boolean | readonly string[]>>>(),
    esFirma: boolean('es_firma').notNull().default(false),

    ip: inet('ip'),
    navegador: text('navegador'),
    sistema: text('sistema'),
    limpiadaEl: momento('limpiada_el'),

    /** Solo en la línea de un bloqueo. */
    intentos: integer('intentos'),
    ultimoIntento: momento('ultimo_intento'),

    /** El pedido que la anotó, o el bloqueo del que es la línea. */
    pedido: uuid('pedido'),
    orden: smallint('orden'),
  },
  (t) => [
    unique('actividad_pedido_sin_repetir').on(t.pedido, t.orden),
    // En el mismo orden en el que se los pide: si no, la base no los puede usar.
    index('actividad_por_fecha').on(t.cuando.desc().nullsFirst(), t.id.desc().nullsFirst()),
    index('actividad_por_quien').on(
      t.autor,
      t.usuarioId,
      t.cuando.desc().nullsFirst(),
      t.id.desc().nullsFirst(),
    ),
    index('actividad_por_clase').on(
      t.clase,
      t.cuando.desc().nullsFirst(),
      t.id.desc().nullsFirst(),
    ),

    check('actividad_clase', sql`${t.clase} in ('acceso', 'descarga', 'cambio', 'borrado')`),
    check('actividad_autor', sql`${t.autor} in ('usuario', 'sistema', 'sin-usuario')`),
    check(
      'actividad_usuario',
      sql`(${t.autor} = 'usuario') = (${t.usuarioId} is not null) and (${t.usuarioId} is null) = (${t.usuarioNombre} is null)`,
    ),
    check(
      'actividad_cosa',
      sql`(${t.cosa} is null) = (${t.cosaId} is null) and (${t.cosa} is not null or ${t.cosaNombre} is null)`,
    ),
    check(
      'actividad_trabajador_sin_nombre',
      sql`${t.cosa} is distinct from 'trabajador' or ${t.cosaNombre} is null`,
    ),
    check('actividad_empresa', sql`(${t.empresaId} is null) = (${t.empresaNombre} is null)`),
    check(
      'actividad_lugar',
      sql`(${t.lugarId} is null) = (${t.lugarNombre} is null) and (${t.lugarId} is null or ${t.empresaId} is not null)`,
    ),
    check('actividad_cambios', sql`jsonb_typeof(${t.cambios}) = 'array'`),
    check('actividad_motivo', sql`char_length(${t.motivo}) between 1 and 500`),
    check('actividad_de_quien', sql`(${t.deQuienId} is null) = (${t.deQuienNombre} is null)`),
    check('actividad_datos', sql`jsonb_typeof(${t.datos}) = 'object'`),
    check(
      'actividad_limpiada',
      sql`${t.limpiadaEl} is null or (${t.ip} is null and ${t.navegador} is null and ${t.sistema} is null and not ${t.esFirma})`,
    ),
    check(
      'actividad_intentos',
      sql`(${t.intentos} is null) = (${t.ultimoIntento} is null) and ${t.intentos} >= 1 and ${t.ultimoIntento} >= ${t.cuando}`,
    ),
    check('actividad_pedido', sql`(${t.pedido} is null) = (${t.orden} is null)`),
  ],
);

export type FilaDeActividad = typeof actividad.$inferSelect;
export type FilaNueva = typeof actividad.$inferInsert;
