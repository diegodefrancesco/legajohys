import { describe, expect, it } from 'vitest';
import { contraste, loQueNoSeLee } from '@/lib/aspecto/contraste';
import { coloresDe } from '@/lib/aspecto/paletas';

describe('el contraste', () => {
  it('se mide como dice la norma', () => {
    expect(contraste('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
    expect(contraste('#FFFFFF', '#FFFFFF')).toBe(1);
    expect(contraste('#777777', '#FFFFFF')).toBeCloseTo(4.48, 2);
  });

  it('todo se lee, en todas las paletas y los dos modos', () => {
    expect(loQueNoSeLee()).toEqual([]);
  });

  it('si un color no se lee, dice cuál, sobre qué fondo, y en qué paleta y modo', () => {
    const problemas = loQueNoSeLee((paleta, modo) => {
      const colores = coloresDe(paleta, modo);
      return paleta === 'azul' && modo === 'oscuro' ? { ...colores, ambar: '#444444' } : colores;
    });
    expect(problemas).toEqual([
      'El texto «tinta» sobre «ambar», en la paleta azul y el modo oscuro: da 1.63 y necesita 4.5.',
    ]);
  });
});
