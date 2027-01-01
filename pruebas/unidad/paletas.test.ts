import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  coloresDe,
  estilosDeLosColores,
  MODO_INICIAL,
  MODOS,
  PALETA_INICIAL,
  PALETAS,
} from '@/lib/aspecto/paletas';

describe('las paletas', () => {
  it('son cuatro, con dos modos', () => {
    expect(PALETAS).toEqual(['verde', 'azul', 'violeta', 'grafito']);
    expect(MODOS).toEqual(['claro', 'oscuro']);
  });

  it('sin elegir, va la verde en claro', () => {
    expect([PALETA_INICIAL, MODO_INICIAL]).toEqual(['verde', 'claro']);
  });

  it('las ocho combinaciones tienen los mismos colores, y ninguno falta', () => {
    const nombres = Object.keys(coloresDe('verde', 'claro')).sort();
    expect(nombres.length).toBeGreaterThan(20);
    for (const paleta of PALETAS) {
      for (const modo of MODOS) {
        const colores = coloresDe(paleta, modo);
        expect(Object.keys(colores).sort()).toEqual(nombres);
        for (const color of Object.values(colores)) expect(color).toMatch(/^#[0-9A-F]{6}$/);
      }
    }
  });

  it('los estados y el rojo son los mismos en todas las paletas', () => {
    const propios = [
      'encabezado',
      'encabezado-texto',
      'encabezado-pasar',
      'encabezado-linea',
      'encabezado-tarjeta',
      'boton',
      'boton-pasar',
      'suave',
      'enlace',
    ];
    for (const modo of MODOS) {
      const fijos = PALETAS.map((paleta) =>
        Object.entries(coloresDe(paleta, modo)).filter(([nombre]) => !propios.includes(nombre)),
      );
      for (const otros of fijos) expect(otros).toEqual(fijos[0]);
    }
  });

  it('el archivo de estilos coincide con la lista (si falla: pnpm colores)', () => {
    const archivo = new URL('../../app/estilos/colores.css', import.meta.url);
    expect(readFileSync(archivo, 'utf8')).toBe(estilosDeLosColores());
  });
});
