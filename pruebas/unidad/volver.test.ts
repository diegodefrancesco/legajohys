import { describe, expect, it } from 'vitest';
import { direccionParaVolver, ingresoParaVolver } from '@/lib/ingreso/volver';

describe('a dónde se vuelve después de ingresar', () => {
  it.each(['/registro-de-actividad', '/registro-de-actividad?desde=2026-12-07&pagina=2', '/a/b'])(
    'a «%s», que es de LegajoHYS',
    (pedida) => {
      expect(direccionParaVolver(pedida)).toBe(pedida);
      const ingreso = new URL(ingresoParaVolver(pedida), 'https://legajo.ejemplo.com');
      expect(ingreso.pathname).toBe('/ingresar');
      expect(ingreso.searchParams.get('volver')).toBe(pedida);
    },
  );

  it.each([
    undefined,
    null,
    ['/a', '/b'],
    '',
    'registro-de-actividad',
    'https://otro.ejemplo.com',
    'https:/otro.ejemplo.com',
    'javascript:alert(1)',
    '//otro.ejemplo.com',
    '///otro.ejemplo.com',
    '/\\otro.ejemplo.com',
    '/\t/otro.ejemplo.com',
    '/.//otro.ejemplo.com',
    '/a/..//otro.ejemplo.com',
    ' /registro-de-actividad',
    '/ingresar?volver=/ingresar',
    `/${'a'.repeat(3_000)}`,
  ])('con «%s», al inicio', (pedida) => {
    expect(direccionParaVolver(pedida)).toBe('/');
  });

  it('si se había pedido el inicio, el ingreso no lo dice', () => {
    expect(ingresoParaVolver('/')).toBe('/ingresar');
    expect(ingresoParaVolver(null)).toBe('/ingresar');
  });
});
