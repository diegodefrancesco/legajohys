import { sql } from 'drizzle-orm';
import { boolean, check, pgTable, text } from 'drizzle-orm/pg-core';

/** Lo que vale para toda la instalación. Es una sola fila, y nace con el primer propietario. */
export const configuracion = pgTable(
  'configuracion',
  {
    /** Siempre `true`: así la base no acepta una segunda fila. */
    unica: boolean('unica').primaryKey().default(true),
    consultora: text('consultora').notNull(),
  },
  (t) => [
    check('configuracion_una_sola', sql`${t.unica}`),
    check(
      'configuracion_consultora',
      sql`char_length(${t.consultora}) between 1 and 100 and ${t.consultora} = btrim(${t.consultora})`,
    ),
  ],
);
