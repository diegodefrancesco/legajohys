import { sql } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import { anotar, conRegistro } from '@/lib/actividad/anotar';
import { fecha, texto } from '@/lib/actividad/cambios';
import type { Anotacion } from '@/lib/actividad/fila';
import type { Base } from '@/lib/db/base';
import { actividad } from '@/lib/db/tablas';
import { nuevoId } from '@/lib/id';
import { instalacionAlDia } from './preparar';

const MARTA = { autor: 'usuario', id: nuevoId(), nombre: 'Marta Ejemplo' } as const;
const CELULAR = { ip: '203.0.113.10', navegador: 'Chrome', sistema: 'Android' };
const DNI = '11.111.111';

/** Una instalación con una tabla más, que hace de módulo que guarda cosas. */
async function conUnModulo() {
  const { base, cliente } = await instalacionAlDia();
  await cliente.query('create table ejemplo (id uuid primary key, nombre text not null)');
  const guardados = async () => (await cliente.query('select * from ejemplo')).rows;
  const entradas = () => base.select().from(actividad).orderBy(actividad.cuando, actividad.id);

  /** Crea un equipo con el identificador que trae de la pantalla, como lo haría un módulo. */
  const crear = (id: string, nombre: string) => (operacion: Base) =>
    operacion
      .execute(sql`insert into ejemplo values (${id}, ${nombre}) on conflict do nothing`)
      .then(({ rowCount }) => ({
        anotar:
          rowCount === 0
            ? ('nada' as const)
            : ({ accion: 'crear', cosa: { clase: 'equipo', id, nombre } } satisfies Anotacion),
        resultado: id,
      }));
  return { base, guardados, entradas, crear };
}

describe('hacer un cambio y anotarlo', () => {
  it('quedan los dos juntos, con quién, desde dónde y la hora del servidor', async () => {
    const { base, guardados, entradas, crear } = await conUnModulo();
    const id = nuevoId();
    const antes = Date.now();
    expect(
      await conRegistro({ quien: MARTA, origen: CELULAR }, crear(id, 'Matafuego 12'), base),
    ).toBe(id);
    expect(await guardados()).toEqual([{ id, nombre: 'Matafuego 12' }]);
    const [entrada, ...otras] = await entradas();
    expect(otras).toEqual([]);
    expect(entrada).toMatchObject({
      clase: 'cambio',
      accion: 'crear',
      autor: 'usuario',
      usuarioId: MARTA.id,
      usuarioNombre: 'Marta Ejemplo',
      cosa: 'equipo',
      cosaId: id,
      cosaNombre: 'Matafuego 12',
      ...CELULAR,
    });
    expect(Math.abs(entrada!.cuando.getTime() - antes)).toBeLessThan(10_000);
  });

  it('si no se puede anotar, tampoco queda el cambio, y el error no dice qué era', async () => {
    const { base, guardados, entradas } = await conUnModulo();
    for (const pasado of [
      // La base lo rechaza: no es un identificador.
      { accion: 'anular', cosa: { clase: 'visita', id: DNI }, motivo: `Era de ${DNI}` },
      // Lo rechaza el programa, antes de llegar a la base.
      { accion: 'anular', cosa: { clase: 'visita', id: nuevoId(), nombre: DNI } },
      [],
    ] as Anotacion[]) {
      const error = await conRegistro(
        { quien: MARTA },
        async (operacion) => {
          await operacion.execute(sql`insert into ejemplo values (${nuevoId()}, 'Matafuego 12')`);
          return { anotar: pasado, resultado: null };
        },
        base,
      ).then(
        () => undefined,
        (falla: unknown) => falla,
      );
      expect(error).toBeInstanceOf(Error);
      const { message, stack, cause } = error as Error;
      expect(`${message} ${stack} ${String(cause)}`).not.toContain(DNI);
      expect(cause).toBeUndefined();
    }
    expect(await guardados()).toEqual([]);
    expect(await entradas()).toEqual([]);
  });

  it('si falla el cambio, no queda ninguna entrada', async () => {
    const { base, entradas, crear } = await conUnModulo();
    await expect(
      conRegistro(
        { quien: MARTA },
        async (operacion) => {
          const pasado = await crear(nuevoId(), 'Matafuego 12')(operacion);
          await anotar({ quien: MARTA }, { accion: 'ingresar' }, operacion);
          await operacion.execute(sql`insert into ejemplo values (${nuevoId()}, null)`);
          return pasado;
        },
        base,
      ),
    ).rejects.toThrow();
    expect(await entradas()).toEqual([]);
  });

  it('el mismo pedido dos veces deja un solo cambio y una sola entrada, también a la vez', async () => {
    const { base, guardados, entradas, crear } = await conUnModulo();
    const id = nuevoId();
    const mandar = () => conRegistro({ quien: MARTA }, crear(id, 'Matafuego 12'), base);
    await Promise.all([mandar(), mandar(), mandar()]);
    await mandar();
    expect(await guardados()).toHaveLength(1);
    expect(await entradas()).toHaveLength(1);
  });

  it('varias cosas de un mismo pedido conservan su orden', async () => {
    const { base, entradas } = await conUnModulo();
    const nombres = Array.from({ length: 12 }, (_, i) => `Equipo ${i + 1}`);
    await conRegistro(
      { quien: MARTA },
      async () => ({
        anotar: nombres.map((nombre) => ({
          accion: 'crear' as const,
          cosa: { clase: 'equipo' as const, id: nuevoId(), nombre },
        })),
        resultado: null,
      }),
      base,
    );
    expect((await entradas()).map(({ cosaNombre }) => cosaNombre)).toEqual(nombres);
  });

  it('un DNI escrito en un texto libre no llega a la base', async () => {
    const { base, entradas } = await conUnModulo();
    await conRegistro(
      { quien: MARTA },
      async () => ({
        anotar: {
          accion: 'modificar',
          cosa: { clase: 'documento', id: nuevoId(), tipo: 'Planilla de asistencia' },
          cambios: [
            fecha('Vencimiento', '2026-08-14', '2027-08-14'),
            // Aunque quien lo construye se equivoque y lo agregue a mano.
            { ...texto('Detalle'), antes: DNI } as never,
          ],
        },
        resultado: null,
      }),
      base,
    );
    const [entrada] = await entradas();
    expect(entrada!.cambios).toHaveLength(2);
    expect(JSON.stringify(entrada)).not.toContain(DNI);
  });
});

describe('anotar algo que no cambia datos', () => {
  const descarga: Anotacion = {
    accion: 'descargar-documento',
    cosa: { clase: 'documento', id: nuevoId(), tipo: 'Medición de ruido' },
  };

  it('el mismo pedido dos veces deja una sola entrada, también a la vez', async () => {
    const { base, entradas } = await conUnModulo();
    const pedido = nuevoId();
    const bajar = () => anotar({ quien: MARTA, pedido }, [descarga, descarga], base);
    await Promise.all([bajar(), bajar(), bajar()]);
    await bajar();
    expect((await entradas()).map(({ orden }) => orden)).toEqual([0, 1]);
    await anotar({ quien: MARTA, pedido: nuevoId() }, descarga, base);
    expect(await entradas()).toHaveLength(3);
  });

  it('sin la IP se anota igual, y el motivo y quién lo había cargado quedan enteros', async () => {
    const { base, entradas } = await conUnModulo();
    const motivo = 'Ñandú 🙂 '.repeat(50).trim();
    const deQuien = { id: nuevoId(), nombre: 'Carla Ejemplo' };
    await anotar(
      { quien: { autor: 'sin-usuario' }, origen: { ...CELULAR, ip: null } },
      { accion: 'anular', cosa: { clase: 'visita', id: nuevoId() }, motivo, deQuien },
      base,
    );
    expect(await entradas()).toMatchObject([
      {
        ip: null,
        navegador: 'Chrome',
        usuarioId: null,
        motivo,
        deQuienId: deQuien.id,
        deQuienNombre: 'Carla Ejemplo',
      },
    ]);
  });
});
