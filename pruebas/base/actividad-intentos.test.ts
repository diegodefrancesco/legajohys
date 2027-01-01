import { describe, expect, it } from 'vitest';
import { sumarIntento } from '@/lib/actividad/intentos';
import { actividad } from '@/lib/db/tablas';
import { nuevoId } from '@/lib/id';
import { instalacionAlDia } from './preparar';

describe('los intentos durante un bloqueo', () => {
  it('340 a la vez dejan una sola línea que cuenta 340, y otro bloqueo tiene la suya', async () => {
    const { base } = await instalacionAlDia();
    const intento = (bloqueo: string) =>
      sumarIntento(
        { bloqueo, accion: 'bloqueo-de-ingreso', quien: { autor: 'sin-usuario' } },
        base,
      );
    const lineas = () => base.select().from(actividad).orderBy(actividad.cuando);

    const primero = nuevoId();
    await intento(primero);
    const [comienzo] = await lineas();
    await Promise.all(Array.from({ length: 339 }, () => intento(primero)));
    const [linea, ...otras] = await lineas();
    expect(otras).toEqual([]);
    expect(linea).toEqual({
      ...comienzo,
      intentos: 340,
      ultimoIntento: linea!.ultimoIntento,
    });
    expect(linea!.ultimoIntento!.getTime()).toBeGreaterThan(linea!.cuando.getTime());

    await intento(nuevoId());
    const [anterior, nueva] = await lineas();
    expect(anterior).toEqual(linea);
    expect(nueva).toMatchObject({ intentos: 1 });
  });
});
