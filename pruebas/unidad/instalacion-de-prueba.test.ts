import { describe, expect, it } from 'vitest';
import { esInstalacionDePrueba } from '@/lib/instalacion-de-prueba';

describe('la marca de instalación de prueba', () => {
  it('vale con «si»', () => {
    expect(esInstalacionDePrueba({ INSTALACION_DE_PRUEBA: 'si' })).toBe(true);
  });

  it('sin la variable, no es de prueba', () => {
    expect(esInstalacionDePrueba({})).toBe(false);
  });

  it.each(['', ' ', 'no', 'SI', 'Si', 'sí', ' si', 'si ', 'true', '1', 'sii'])(
    'con «%s», no es de prueba',
    (valor) => {
      expect(esInstalacionDePrueba({ INSTALACION_DE_PRUEBA: valor })).toBe(false);
    },
  );
});
