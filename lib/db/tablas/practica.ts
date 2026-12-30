import { pgTable, uuid } from 'drizzle-orm/pg-core';

export const practica = pgTable('practica', { id: uuid().primaryKey() });
