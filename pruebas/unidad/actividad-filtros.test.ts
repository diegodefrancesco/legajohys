import { describe, expect, it } from 'vitest';
import { errorDeFechas, leerFiltros } from '@/lib/actividad/filtros';

const ID = '01900000-0000-7000-8000-000000000003';

describe('los filtros de la dirección', () => {
  it('los que están bien escritos se leen', () => {
    const todos = { desde: '2026-12-07', hasta: '2026-12-13', quien: ID, clase: 'borrado' };
    expect(leerFiltros({ ...todos, pagina: '2' })).toEqual(todos);
    expect(leerFiltros({ quien: 'sistema' }).quien).toBe('sistema');
    expect(leerFiltros({ quien: 'sin-usuario' }).quien).toBe('sin-usuario');
  });

  it('uno repetido o mal escrito se ignora, sin perder los demás', () => {
    for (const malo of [
      { desde: '2026-02-30' },
      { desde: ['2026-12-07', '2026-12-08'] },
      { hasta: '13/12/2026' },
      { quien: 'Pedro Ejemplo' },
      { quien: `${ID}' or 1=1` },
      { clase: 'toString' },
      { clase: '' },
    ]) {
      const leidos = Object.values(leerFiltros(malo)).filter(Boolean);
      expect(leidos, JSON.stringify(malo)).toEqual([]);
      expect(leerFiltros({ quien: 'sistema', ...malo, desde: '2026-12-07' }).desde).toBe(
        '2026-12-07',
      );
    }
  });

  it('«hasta» anterior a «desde» da su error; el mismo día, no', () => {
    expect(errorDeFechas({ desde: '2026-12-13', hasta: '2026-12-07' })).toContain('Hasta');
    expect(errorDeFechas({ desde: '2026-12-07', hasta: '2026-12-07' })).toBeUndefined();
    expect(errorDeFechas({ hasta: '2026-12-07' })).toBeUndefined();
  });
});
