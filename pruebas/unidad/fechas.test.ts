import { describe, expect, it } from 'vitest';
import { esFecha, mostrarDia, mostrarFecha, mostrarHora, mostrarMomento } from '@/lib/fechas';

describe('las fechas', () => {
  it('un momento se muestra en la hora de Argentina, aunque en otra parte ya sea otro día', () => {
    const casiMedianoche = new Date('2027-01-01T02:30:00Z');
    expect(mostrarMomento(casiMedianoche)).toBe('31/12/2026, 23:30');
    expect(mostrarDia(casiMedianoche)).toBe('31/12/2026');
    expect(mostrarHora(casiMedianoche)).toBe('23:30');
  });

  it('la medianoche es la hora 00, y no la 24', () => {
    expect(mostrarMomento(new Date('2027-08-14T03:00:00Z'))).toBe('14/08/2027, 00:00');
  });

  it('una fecha sin hora no cambia de día', () => {
    expect(mostrarFecha('2027-08-14')).toBe('14/08/2027');
  });

  it('reconoce las fechas que existen', () => {
    expect(['2027-08-14', '2028-02-29'].every(esFecha)).toBe(true);
    for (const mala of ['', '2027-02-29', '2027-13-01', '14/08/2027', '2027-8-14', '0000-01-01']) {
      expect(esFecha(mala), mala).toBe(false);
    }
  });
});
