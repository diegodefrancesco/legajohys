import { describe, expect, it } from 'vitest';
import { buscarActividad } from '@/lib/actividad/buscar';
import { type Anotacion, armarFila, type Quien } from '@/lib/actividad/fila';
import { crearPool } from '@/lib/db/conexion';
import { actividad } from '@/lib/db/tablas';
import { drizzle } from 'drizzle-orm/node-postgres';
import { nuevoId } from '@/lib/id';
import { instalacionAlDia } from './preparar';

const MARTA: Quien = { autor: 'usuario', id: nuevoId(), nombre: 'Marta Ejemplo' };
const PEDRO: Quien = { autor: 'usuario', id: nuevoId(), nombre: 'Pedro Ejemplo' };
const INGRESO: Anotacion = { accion: 'ingresar' };
const BORRADO: Anotacion = { accion: 'borrar', cosa: { clase: 'visita', id: nuevoId() } };

const fila = (cuando: string, quien: Quien, anotacion: Anotacion = INGRESO) => ({
  ...armarFila({ quien }, anotacion),
  cuando: new Date(cuando),
});

describe('buscar en el registro', () => {
  it('sin entradas, no hay nada', async () => {
    const { base } = await instalacionAlDia();
    expect(await buscarActividad({ filtros: {} }, base)).toEqual({
      filas: [],
      total: 0,
      pagina: 1,
      quienes: [],
      filtros: { quien: undefined },
    });
  });

  it('va de a 25, lo más nuevo arriba, y en el mismo orden si tienen la misma hora', async () => {
    const { base } = await instalacionAlDia();
    // De a tres con la misma hora.
    const filas = Array.from({ length: 60 }, (_, i) =>
      fila(new Date(Date.UTC(2026, 11, 1, 10, Math.floor(i / 3))).toISOString(), MARTA),
    );
    await base
      .insert(actividad)
      .values(filas.toSorted((a, b) => a.id.at(-1)!.localeCompare(b.id.at(-1)!)));
    const ids = filas.map(({ id }) => id).reverse();
    const pagina = async (cual?: string) => {
      const { filas: vistas, ...resto } = await buscarActividad(
        { filtros: {}, pagina: cual },
        base,
      );
      return { ids: vistas.map(({ id }) => id), total: resto.total, pagina: resto.pagina };
    };
    expect(await pagina()).toEqual({ ids: ids.slice(0, 25), total: 60, pagina: 1 });
    expect(await pagina('2')).toEqual({ ids: ids.slice(25, 50), total: 60, pagina: 2 });
    expect(await pagina('900')).toEqual({ ids: ids.slice(50), total: 60, pagina: 3 });
    expect(await pagina('hola')).toMatchObject({ pagina: 1 });
  });

  it('cada filtro deja solo lo que cumple, solo y combinado', async () => {
    const { base } = await instalacionAlDia();
    await base
      .insert(actividad)
      .values([
        fila('2026-12-07T12:00:00Z', MARTA),
        fila('2026-12-08T12:00:00Z', PEDRO),
        fila('2026-12-09T12:00:00Z', PEDRO, BORRADO),
        fila('2026-12-10T12:00:00Z', { autor: 'sistema' }, BORRADO),
        fila('2026-12-11T12:00:00Z', { autor: 'sin-usuario' }),
      ]);
    const dias = async (filtros: Parameters<typeof buscarActividad>[0]['filtros']) => {
      const { filas, total } = await buscarActividad({ filtros }, base);
      expect(total).toBe(filas.length);
      return filas.map(({ cuando }) => cuando.getUTCDate());
    };
    expect(await dias({})).toEqual([11, 10, 9, 8, 7]);
    expect(await dias({ desde: '2026-12-09' })).toEqual([11, 10, 9]);
    expect(await dias({ hasta: '2026-12-09' })).toEqual([9, 8, 7]);
    expect(await dias({ desde: '2026-12-08', hasta: '2026-12-08' })).toEqual([8]);
    expect(await dias({ desde: '2026-12-09', hasta: '2026-12-08' })).toEqual([]);
    expect(await dias({ quien: PEDRO.id })).toEqual([9, 8]);
    expect(await dias({ quien: 'sistema' })).toEqual([10]);
    expect(await dias({ quien: 'sin-usuario' })).toEqual([11]);
    expect(await dias({ clase: 'borrado' })).toEqual([10, 9]);
    expect(await dias({ clase: 'descarga' })).toEqual([]);
    expect(
      await dias({ desde: '2026-12-07', hasta: '2026-12-10', quien: PEDRO.id, clase: 'borrado' }),
    ).toEqual([9]);
    // Alguien que no tiene ninguna entrada no está en la lista, y se ignora.
    expect(await dias({ quien: nuevoId() })).toHaveLength(5);
  });

  it('lo hecho a las 23:30 cae en su día de Argentina', async () => {
    const { base } = await instalacionAlDia();
    await base
      .insert(actividad)
      .values([fila('2026-12-10T02:59:59.999Z', MARTA), fila('2026-12-10T03:00:00Z', PEDRO)]);
    const del = async (dia: string) =>
      (await buscarActividad({ filtros: { desde: dia, hasta: dia } }, base)).filas.map(
        ({ usuarioNombre }) => usuarioNombre,
      );
    expect(await del('2026-12-09')).toEqual(['Marta Ejemplo']);
    expect(await del('2026-12-10')).toEqual(['Pedro Ejemplo']);
  });

  it('«quién» muestra a cada uno una vez, con su último nombre', async () => {
    const { base } = await instalacionAlDia();
    await base
      .insert(actividad)
      .values([
        fila('2026-12-07T12:00:00Z', { ...PEDRO, nombre: 'Pedro Ficticio' }),
        fila('2026-12-09T12:00:00Z', PEDRO),
        fila('2026-12-08T12:00:00Z', { ...PEDRO, nombre: 'Pedrito Ejemplo' }),
        fila('2026-12-07T12:00:00Z', { autor: 'sin-usuario' }),
        fila('2026-12-07T12:00:00Z', { autor: 'sistema' }),
        fila('2026-12-07T12:00:00Z', MARTA),
      ]);
    const { quienes } = await buscarActividad({ filtros: {} }, base);
    expect(quienes).toEqual([
      { valor: MARTA.id, texto: 'Marta Ejemplo' },
      { valor: PEDRO.id, texto: 'Pedro Ejemplo' },
      { valor: 'sistema', texto: 'LegajoHYS' },
      { valor: 'sin-usuario', texto: 'Sin usuario' },
    ]);
    const { filas } = await buscarActividad({ filtros: { quien: PEDRO.id } }, base);
    // Cada línea conserva el nombre de ese día.
    expect(filas.map(({ usuarioNombre }) => usuarioNombre)).toEqual([
      'Pedro Ejemplo',
      'Pedrito Ejemplo',
      'Pedro Ficticio',
    ]);
  });

  it('si la base no responde, el error no dice su dirección ni qué se buscaba', async () => {
    const pool = crearPool('postgresql://ana:clave-secreta@127.0.0.1:1/base-secreta');
    const error = await buscarActividad({ filtros: { quien: 'sistema' } }, drizzle(pool)).catch(
      (falla: Error) => falla,
    );
    expect(error).toMatchObject({ name: 'ErrorDeLaBase' });
    expect(error).not.toHaveProperty('cause');
    expect((error as Error).message).not.toMatch(/secreta|127|select/);
    await pool.end();
  });
});
