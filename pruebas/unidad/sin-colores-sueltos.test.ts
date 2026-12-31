import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const RAIZ = join(import.meta.dirname, '../..');
const GENERADO = join('app', 'estilos', 'colores.css');

const COLOR =
  /#[0-9a-f]{3,8}\b|\b(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(|(?<=[:\s,(])(white|black|red|green|blue|yellow|orange|gr[ae]y|silver|navy|purple|brown|pink|gold|crimson|tomato|teal)(?=\s*[;,)\s])/gi;
const ESTILO_SUELTO = /\bstyle\s*=/g;

function archivos(terminaciones: RegExp): string[] {
  return ['app', 'componentes'].flatMap((carpeta) =>
    readdirSync(join(RAIZ, carpeta), { recursive: true, encoding: 'utf8' })
      .map((archivo) => join(carpeta, archivo))
      .filter((archivo) => terminaciones.test(archivo) && archivo !== GENERADO),
  );
}

function buscar(terminaciones: RegExp, que: RegExp): string[] {
  return archivos(terminaciones).flatMap((archivo) =>
    [...readFileSync(join(RAIZ, archivo), 'utf8').matchAll(que)].map(
      ([hallado]) => `${archivo}: ${hallado}`,
    ),
  );
}

describe('los estilos de las pantallas', () => {
  it('ningún archivo escribe un color: se piden por su uso', () => {
    expect(archivos(/\.(css|tsx?)$/).length).toBeGreaterThan(10);
    expect(buscar(/\.css$/, COLOR)).toEqual([]);
    expect(buscar(/\.tsx?$/, /#[0-9a-f]{3,8}\b|\b(rgba?|hsla?|oklch)\(/gi)).toEqual([]);
  });

  it('ninguna pieza lleva estilos adentro: el límite de programas los frena', () => {
    expect(buscar(/\.tsx$/, ESTILO_SUELTO)).toEqual([]);
  });

  it('todo color que se pide está en la lista', () => {
    const definidos = new Set(
      archivos(/\.css$/)
        .concat(GENERADO)
        .flatMap((archivo) =>
          [...readFileSync(join(RAIZ, archivo), 'utf8').matchAll(/(--[a-z-]+):/g)].map(
            ([, nombre]) => nombre,
          ),
        ),
    );
    const pedidos = buscar(/\.css$/, /(?<=var\()--[a-z-]+/g);
    expect(pedidos.filter((pedido) => !definidos.has(pedido.split(': ')[1]))).toEqual([]);
  });
});
