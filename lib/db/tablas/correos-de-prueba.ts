import { pgTable, text, uuid } from 'drizzle-orm/pg-core';
import { momento } from './momento';

/** Los correos que se habrían mandado. Se llena solo en una instalación de prueba. */
export const correosDePrueba = pgTable('correos_de_prueba', {
  id: uuid('id').primaryKey(),
  cuando: momento('cuando').notNull(),
  para: text('para').notNull(),
  asunto: text('asunto').notNull(),
  texto: text('texto').notNull(),
});
