import { sql } from 'drizzle-orm';
import { boolean, check, index, inet, integer, pgTable, text, uuid } from 'drizzle-orm/pg-core';
import { momento } from './momento';

export type Rol = 'propietario' | 'colaborador';

/** Quienes pueden ingresar. Un usuario no se borra: su nombre está en lo que hizo. */
export const usuarios = pgTable(
  'usuarios',
  {
    id: uuid('id').primaryKey(),
    nombre: text('nombre').notNull(),
    apellido: text('apellido').notNull(),
    /** En minúsculas y sin espacios en las puntas: dos usuarios no pueden tener el mismo. */
    correo: text('correo').notNull().unique('usuarios_correo_sin_repetir'),
    rol: text('rol').$type<Rol>().notNull(),
  },
  (t) => [
    check(
      'usuarios_nombre',
      sql`char_length(${t.nombre}) between 1 and 100 and ${t.nombre} = btrim(${t.nombre})`,
    ),
    check(
      'usuarios_apellido',
      sql`char_length(${t.apellido}) between 1 and 100 and ${t.apellido} = btrim(${t.apellido})`,
    ),
    check(
      'usuarios_correo',
      sql`char_length(${t.correo}) between 3 and 254 and ${t.correo} = lower(btrim(${t.correo}))`,
    ),
    check('usuarios_rol', sql`${t.rol} in ('propietario', 'colaborador')`),
  ],
);

const deUnUsuario = (nombre: string) =>
  uuid(nombre)
    .notNull()
    .references(() => usuarios.id);

/**
 * La contraseña de cada usuario, guardada de forma que no se puede leer. Va aparte de sus datos,
 * para que nada de lo que los muestra o los copia la lleve por error.
 */
export const claves = pgTable('claves', {
  id: uuid('id').primaryKey(),
  usuarioId: deUnUsuario('usuario_id').unique('claves_una_por_usuario'),
  contrasena: text('contrasena').notNull(),
  // Los dos que siguen los pide la herramienta de ingreso: acá valen siempre lo mismo.
  cuenta: uuid('cuenta').notNull(),
  proveedor: text('proveedor').notNull().default('credential'),
  creada: momento('creada').notNull(),
  cambiada: momento('cambiada').notNull(),
});

/** Cada aparato en el que alguien tiene la sesión abierta. */
export const sesiones = pgTable(
  'sesiones',
  {
    id: uuid('id').primaryKey(),
    usuarioId: deUnUsuario('usuario_id'),
    token: text('token').notNull().unique('sesiones_token_sin_repetir'),
    ip: inet('ip'),
    /** Resumido, como «Chrome en Android». */
    aparato: text('aparato'),
    ingreso: momento('ingreso').notNull(),
    ultimoUso: momento('ultimo_uso').notNull(),
    vence: momento('vence').notNull(),
    /** Si se marcó «No cerrar sesión». Si no, vence mucho antes. */
    queda: boolean('queda').notNull().default(false),
  },
  (t) => [
    index('sesiones_por_usuario').on(t.usuarioId),
    index('sesiones_por_vencimiento').on(t.vence),
    // 30 días, aunque se use todos los días.
    check('sesiones_vence', sql`${t.vence} <= ${t.ingreso} + interval '720 hours'`),
  ],
);

/** Los enlaces para cambiar la contraseña. Se guarda su huella: con ella no se arma el enlace. */
export const enlaces = pgTable(
  'enlaces',
  {
    id: uuid('id').primaryKey(),
    huella: text('huella').notNull().unique('enlaces_huella_sin_repetir'),
    usuarioId: deUnUsuario('usuario_id').unique('enlaces_uno_por_usuario'),
    vence: momento('vence').notNull(),
    creado: momento('creado').notNull(),
    cambiado: momento('cambiado').notNull(),
  },
  (t) => [index('enlaces_por_vencimiento').on(t.vence)],
);

/** Los errores de cada conexión a internet, en todas las pantallas donde se escribe una clave. */
export const frenos = pgTable(
  'frenos',
  {
    /** La IP. De las de la versión nueva (IPv6), solo la parte que comparte toda una casa. */
    conexion: text('conexion').primaryKey(),
    errores: integer('errores').notNull(),
    ultimo: momento('ultimo').notNull(),
    /** Hasta cuándo espera. Vacío si todavía puede probar. */
    espera: momento('espera'),
  },
  (t) => [
    index('frenos_por_ultimo').on(t.ultimo),
    check('frenos_errores', sql`${t.errores} between 0 and 5`),
  ],
);

/**
 * Lo que se probó en la última hora. Ocupa su lugar antes de comprobarse: si se contara después,
 * muchos a la vez pasarían todos.
 */
export const intentos = pgTable(
  'intentos',
  {
    /** El identificador que pone la pantalla: el mismo pedido no cuenta dos veces. */
    pedido: uuid('pedido').primaryKey(),
    /** El usuario, la huella de un correo que no es de nadie o la pantalla. Nunca un correo. */
    sobre: text('sobre').notNull(),
    conexion: text('conexion'),
    cuando: momento('cuando').notNull(),
    estado: text('estado').$type<'probando' | 'error' | 'bien' | 'enlace'>().notNull(),
  },
  (t) => [
    index('intentos_por_sobre').on(t.sobre, t.cuando),
    index('intentos_por_conexion').on(t.conexion, t.cuando),
    index('intentos_por_fecha').on(t.cuando),
    check('intentos_estado', sql`${t.estado} in ('probando', 'error', 'bien', 'enlace')`),
  ],
);

/** A qué línea del registro de actividad se suman los intentos que se repiten. */
export const lineasDeIntentos = pgTable(
  'lineas_de_intentos',
  {
    /** El usuario, o `nadie`. */
    sobre: text('sobre').primaryKey(),
    linea: uuid('linea').notNull(),
    intentos: integer('intentos').notNull(),
    /** Desde cuándo se empieza otra cuenta, con otra línea. */
    vence: momento('vence').notNull(),
  },
  (t) => [index('lineas_de_intentos_por_vencimiento').on(t.vence)],
);

/** Las claves de emergencia que ya se usaron. Se pueden reconocer, pero no leer. */
export const emergenciasUsadas = pgTable('emergencias_usadas', {
  id: uuid('id').primaryKey(),
  clave: text('clave').notNull(),
  cuando: momento('cuando').notNull(),
});
