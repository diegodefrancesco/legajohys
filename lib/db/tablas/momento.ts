import { timestamp } from 'drizzle-orm/pg-core';

/** Un momento, guardado en hora universal. */
export const momento = (nombre: string) => timestamp(nombre, { withTimezone: true });
