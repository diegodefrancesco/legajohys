import { describe, expect, it } from 'vitest';
import { cuantasPaginas, paginaPedida, paginasALaVista } from '@/lib/paginas';

describe('las páginas de una lista', () => {
  it.each([
    [0, 1],
    [25, 1],
    [26, 2],
    [143, 6],
  ])('con %i renglones son %i', (total, paginas) => {
    expect(cuantasPaginas(total)).toBe(paginas);
  });

  it.each([
    [undefined, 1],
    ['3', 3],
    ['0', 1],
    ['99', 6],
    ['-2', 1],
    ['hola', 1],
    [['2', '3'], 1],
  ])('si se pide %j, va la %i', (pedida, pagina) => {
    expect(paginaPedida(pedida, 143)).toBe(pagina);
  });

  it.each([
    [1, 2, [1, 2]],
    [1, 6, [1, 2, null, 6]],
    [3, 6, [1, 2, 3, 4, 5, 6]],
    [5, 9, [1, null, 4, 5, 6, null, 9]],
    [9, 9, [1, null, 8, 9]],
  ])('en la %i de %i se ven %j', (pagina, ultima, vistas) => {
    expect(paginasALaVista(pagina, ultima)).toEqual(vistas);
  });
});
