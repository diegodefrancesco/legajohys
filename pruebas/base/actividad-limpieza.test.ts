import { describe, expect, it } from 'vitest';
import { armarFila } from '@/lib/actividad/fila';
import { limpiarConexiones } from '@/lib/actividad/limpieza';
import { actividad, type FilaNueva } from '@/lib/db/tablas';
import { nuevoId } from '@/lib/id';
import { instalacionAlDia } from './preparar';

const origen = { ip: '203.0.113.10', navegador: 'Chrome', sistema: 'Android' };
const NADA = { ip: null, navegador: null, sistema: null };

function haceMeses(meses: number): Date {
  const momento = new Date();
  momento.setUTCDate(1);
  momento.setUTCMonth(momento.getUTCMonth() - meses);
  return momento;
}

describe('la limpieza de los 12 meses', () => {
  it('borra los datos de la conexión solo de las viejas que no son firmas, y una sola vez', async () => {
    const { base } = await instalacionAlDia();
    const quien = { autor: 'sistema' } as const;
    const comun = armarFila({ quien, origen }, { accion: 'ingresar' });
    const firma = armarFila(
      { quien, origen },
      { accion: 'firmar', cosa: { clase: 'checklist', id: nuevoId() } },
    );
    const filas = {
      vieja: { ...comun, cuando: haceMeses(13) },
      soloConIp: { ...comun, ...NADA, ip: origen.ip, cuando: haceMeses(20) },
      firmaVieja: { ...firma, cuando: haceMeses(13) },
      reciente: { ...comun, cuando: haceMeses(11) },
      sinDatos: { ...comun, ...NADA, cuando: haceMeses(13) },
    } satisfies Record<string, FilaNueva>;
    await base.insert(actividad).values(
      Object.values(filas).map((fila, i) => ({
        ...fila,
        id: nuevoId(),
        pedido: nuevoId(),
        orden: i,
      })),
    );
    const leer = async () => {
      const todas = await base.select().from(actividad).orderBy(actividad.orden);
      return Object.fromEntries(Object.keys(filas).map((cual, i) => [cual, todas[i]!]));
    };

    const antes = await leer();
    expect(await limpiarConexiones(base)).toBe(2);
    const despues = await leer();
    for (const cual of ['vieja', 'soloConIp']) {
      const { limpiadaEl } = despues[cual]!;
      expect(Math.abs(limpiadaEl!.getTime() - Date.now())).toBeLessThan(10_000);
      expect(despues[cual]).toEqual({ ...antes[cual], ...NADA, limpiadaEl });
    }
    for (const cual of ['firmaVieja', 'reciente', 'sinDatos']) {
      expect(despues[cual], cual).toEqual(antes[cual]);
    }

    expect(await limpiarConexiones(base)).toBe(0);
    expect(await leer()).toEqual(despues);
  });
});
