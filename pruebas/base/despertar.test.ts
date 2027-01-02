import { sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { describe, expect, it } from 'vitest';
import { alDespertar, crearPool } from '@/lib/db/conexion';
import { instalacionAlDia } from './preparar';

describe('la primera consulta de una visita', () => {
  it('espera a que la base se despierte', async () => {
    const { base } = await instalacionAlDia();
    const dormida = drizzle(crearPool('postgresql://ana:clave@127.0.0.1:1/base'));
    let intentos = 0;
    const leido = await alDespertar(async () => {
      intentos += 1;
      return (intentos < 3 ? dormida : base).execute(sql`select 1 as uno`);
    });
    expect(leido.rows).toEqual([{ uno: 1 }]);
    expect(intentos).toBe(3);
  });

  it('si a la base le falta una tabla, no espera: falla en el momento', async () => {
    const { base } = await instalacionAlDia();
    let intentos = 0;
    await expect(
      alDespertar(() => {
        intentos += 1;
        return base.execute(sql`select * from no_existe`);
      }),
    ).rejects.toThrow();
    expect(intentos).toBe(1);
  });
});
