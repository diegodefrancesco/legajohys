import { describe, expect, it } from 'vitest';
import { finDelDia } from '@/lib/fechas';
import { conexionDe } from '@/lib/ingreso/conexion';

describe('cómo se reconoce una conexión', () => {
  it.each([
    [null, null],
    ['203.0.113.10', '203.0.113.10'],
    ['::ffff:203.0.113.10', '203.0.113.10'],
    ['2001:db8:1:2:3:4:5:6', '2001:db8:1:2::/64'],
    ['2001:DB8:1:2::9', '2001:db8:1:2::/64'],
    ['2001:0db8:0001:0002:ffff::', '2001:db8:1:2::/64'],
    ['2001:db8::1', '2001:db8:0:0::/64'],
    ['::1', '0:0:0:0::/64'],
  ])('%s es %s', (ip, conexion) => expect(conexionDe(ip)).toBe(conexion));
});

describe('cuándo termina el día', () => {
  it('es a la medianoche de Argentina', () => {
    for (const momento of [
      '2027-01-01T03:00:00Z',
      '2027-01-01T12:34:56Z',
      '2027-01-02T02:59:59Z',
    ]) {
      expect(finDelDia(new Date(momento)).toISOString()).toBe('2027-01-02T03:00:00.000Z');
    }
  });
});
