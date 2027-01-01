import { describe, expect, it } from 'vitest';
import { iniciales } from '@/lib/iniciales';

describe('las iniciales de un usuario', () => {
  it.each([
    ['Dana Ficticia', 'DF'],
    ['María José Ejemplo', 'ME'],
    ['  ángela   ñandú ', 'ÁÑ'],
    ['Dana', 'D'],
  ])('de «%s» son %s', (nombre, esperadas) => {
    expect(iniciales(nombre)).toBe(esperadas);
  });
});
