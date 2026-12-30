import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { actualizarLaBase } from '@/lib/db/actualizar';
import { tablasDeLaBase } from '@/lib/db/tablas-de-la-base';
import { revisarViaje, viajeEnElZip } from '@/lib/db/viaje-zip';
import { baseDescartable } from './preparar';

const CAMBIOS = fileURLToPath(new URL('../../drizzle', import.meta.url));

describe('qué tablas viajan en el ZIP', () => {
  it('cada tabla de LegajoHYS lo dice, y la lista no nombra ninguna de más', async () => {
    const { direccion, cliente } = await baseDescartable();
    await actualizarLaBase({ direccion, carpeta: CAMBIOS });
    expect(revisarViaje(await tablasDeLaBase(cliente))).toEqual([]);
  });

  it('avisa si una tabla no lo dice, esté donde esté', async () => {
    const { direccion, cliente } = await baseDescartable();
    await actualizarLaBase({ direccion, carpeta: CAMBIOS });
    await cliente.query('create table olvidada (id uuid primary key)');
    await cliente.query('create schema libreria');
    await cliente.query('create table libreria.interna (id uuid primary key)');
    expect(revisarViaje(await tablasDeLaBase(cliente))).toEqual([
      'La tabla libreria.interna no dice si viaja en el ZIP.',
      'La tabla olvidada no dice si viaja en el ZIP.',
    ]);
  });

  it('avisa si la lista nombra una tabla que no existe', () => {
    expect(revisarViaje([], { vieja: { viaja: 'empresa' } })).toEqual([
      'La lista nombra la tabla vieja, que no existe.',
    ]);
  });

  it('la que no viaja tiene que llevar su motivo', () => {
    const tablas = [{ esquema: 'public', nombre: 'interna' }];
    expect(revisarViaje(tablas, { interna: { viaja: 'no-viaja', motivo: ' ' } })).toEqual([
      'La tabla interna no viaja, y falta el motivo.',
    ]);
    for (const viaje of Object.values(viajeEnElZip)) {
      if (viaje.viaja === 'no-viaja') expect(viaje.motivo).not.toBe('');
    }
  });
});
