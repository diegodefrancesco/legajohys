import { readdirSync, readFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import { describe, expect, it } from 'vitest';

const RAIZ = join(import.meta.dirname, '../..');
const COLORES = join('app', 'estilos', 'colores.css');
const MEDIDAS = join('app', 'estilos', 'medidas.css');

const COLOR =
  /#[0-9a-f]{3,8}\b|\b(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(|(?<=[:\s,(])(white|black|red|green|blue|yellow|orange|gr[ae]y|silver|navy|purple|brown|pink|gold|crimson|tomato|teal)(?=\s*[;,)\s])/gi;

/** Un número con su unidad. No son medidas de la lista las partes de un total (%, fr, dvh, vw). */
const MEDIDA = /(?<![\w-])-?[\d.]+(px|r?em|ex|ch|ic|r?lh|cm|mm|in|pt|pc|q)\b/gi;
/** Las propiedades que dibujan una línea. Solo ahí va un grosor de 2 o 3 píxeles. */
const LINEA = /^(border|outline|text-(decoration|underline)|box-shadow)/;
/** Un ancho en el que cambia la forma de la pantalla. */
const CORTE = /\([^()]*\bwidth\b[^()]*\)/g;
/** Los dos que hay, y el lugar que tienen que tener cuatro campos para ir en un renglón. */
const CORTES = [
  '(width < 48em)',
  '(width >= 48em)',
  '(width < 64em)',
  '(width >= 64em)',
  '(width >= 48rem)',
];
/** Dónde se escriben: las reglas de los estilos y lo que pregunta un programa. */
const DONDE = /@(?:media|container)[^{]+|matchMedia\([^;]+|'\(width[^']+'/g;

function archivos(terminaciones: RegExp, carpetas = ['app', 'componentes']): string[] {
  return carpetas.flatMap((carpeta) =>
    readdirSync(join(RAIZ, carpeta), { recursive: true, encoding: 'utf8' })
      .map((archivo) => join(carpeta, archivo))
      .filter((archivo) => terminaciones.test(archivo) && archivo !== COLORES),
  );
}

const leer = (archivo: string) => readFileSync(join(RAIZ, archivo), 'utf8');

function buscar(lista: string[], que: RegExp): string[] {
  return lista.flatMap((archivo) =>
    [...leer(archivo).matchAll(que)].map(([hallado]) => `${archivo}: ${hallado}`),
  );
}

/** Lo que se escribió con un número, en vez de pedirlo por su nombre. */
function medidasSueltas(css: string): string[] {
  const sinComentarios = css.replace(/\/\*[\s\S]*?\*\//g, '');
  return [...sinComentarios.matchAll(/([\w-]+)\s*:\s*([^;{}]+);/g)].flatMap(
    ([entera, propiedad = '', valor = '']) => {
      const permitidas = LINEA.test(propiedad) ? /^-?[123]px$/ : /^-?1px$/;
      const sueltas = [...valor.matchAll(MEDIDA)].filter(([una]) => !permitidas.test(una));
      // Sin unidad también se puede: el alto de un renglón, o multiplicar una de la lista.
      const sinUnidad = /^(line-height|zoom|scale)$/.test(propiedad)
        ? /\d/.test(valor.replace(/var\([^)]*\)/g, ''))
        : /[*]/.test(valor);
      return sueltas.length > 0 || sinUnidad ? [entera.replace(/\s+/g, ' ')] : [];
    },
  );
}

describe('los estilos', () => {
  it('ningún archivo escribe un color: se piden por su uso', () => {
    expect(archivos(/\.(css|tsx?)$/).length).toBeGreaterThan(10);
    expect(buscar(archivos(/\.css$/), COLOR)).toEqual([]);
    expect(buscar(archivos(/\.tsx?$/), /#[0-9a-f]{3,8}\b|\b(rgba?|hsla?|oklch)\(/gi)).toEqual([]);
  });

  it('ningún archivo escribe una medida: salen todas de la lista', () => {
    const sueltas = archivos(/\.css$/)
      .filter((archivo) => archivo !== MEDIDAS)
      .flatMap((archivo) => medidasSueltas(leer(archivo)).map((una) => `${archivo}: ${una}`));
    expect(sueltas).toEqual([]);
    // El tamaño de un ícono también es una medida.
    expect(buscar(archivos(/\.tsx$/), /\bsize\s*=/g)).toEqual([]);
  });

  it('esa prueba encuentra las que tiene que encontrar', () => {
    for (const mala of [
      'padding: 13px;',
      'gap: 2px;',
      'margin: 0 0.8rem;',
      'width: calc(100% - 20px);',
      'width: calc(var(--espacio-3) * 1.3);',
      'line-height: 1.4;',
      'font: 600 1.1rem/1 var(--familia);',
      '--propia: 7px;',
    ]) {
      expect(medidasSueltas(`.una { ${mala} }`), mala).toHaveLength(1);
    }
    for (const buena of [
      'padding: 0 var(--espacio-3);',
      'border: 1px solid var(--linea);',
      'outline-offset: -3px;',
      'width: min(var(--ancho-ventana), 100% - var(--espacio-7));',
      'grid-template-columns: minmax(0, 1fr);',
      'transition: opacity 0.2s;',
    ]) {
      expect(medidasSueltas(`.una { ${buena} }`), buena).toEqual([]);
    }
  });

  it('las pantallas no tienen estilos propios: se arman con piezas', () => {
    const pantallas = archivos(/\.css$/, ['app']).filter(
      (archivo) => !archivo.startsWith(join('app', 'estilos') + sep),
    );
    expect(pantallas).toEqual([]);
    expect(buscar(archivos(/\.tsx$/, ['app']), /\bclassName\b/g)).toEqual([]);
  });

  it('ninguna pieza lleva estilos adentro: el límite de programas los frena', () => {
    expect(buscar(archivos(/\.tsx$/), /\bstyle\s*=/g)).toEqual([]);
  });

  it('hay tres tamaños de pantalla, y ningún archivo cambia la forma en otro ancho', () => {
    const cortes = (texto: string) =>
      [...texto.matchAll(DONDE)].flatMap(([uno]) => [...uno.matchAll(CORTE)].map(([cual]) => cual));
    const todos = archivos(/\.(css|tsx?)$/).flatMap((archivo) =>
      cortes(leer(archivo)).map((corte) => ({ archivo, corte })),
    );
    expect(todos.filter(({ corte }) => !CORTES.includes(corte))).toEqual([]);
    expect(new Set(todos.map(({ corte }) => corte))).toEqual(new Set(CORTES));
    // Y encuentra otro, lo escriba como lo escriba.
    for (const malo of [
      '@media (max-width: 600px) {',
      '@media (30em < width < 48em) {',
      '@container (width >= 20rem) {',
      "window.matchMedia('(min-width: 900px)');",
      "const ANCHA = '(width >= 90em)';",
    ]) {
      expect(cortes(malo).filter((corte) => !CORTES.includes(corte)).length, malo).toBeGreaterThan(
        0,
      );
    }
  });

  it('todo lo que se pide por su nombre está en una lista, y no sobra ninguna medida', () => {
    const nombres = (archivo: string) =>
      [...leer(archivo).matchAll(/(--[a-z0-9-]+):/g)].map(([, nombre]) => nombre!);
    const estilos = archivos(/\.css$/);
    const definidos = new Set([...estilos, COLORES].flatMap(nombres));
    const pedidos = buscar(estilos, /(?<=var\()--[a-z0-9-]+/g);
    expect(pedidos.filter((pedido) => !definidos.has(pedido.split(': ')[1]!))).toEqual([]);

    const usados = new Set(pedidos.map((pedido) => pedido.split(': ')[1]));
    const medidas = nombres(MEDIDAS);
    expect(medidas.filter((medida) => !usados.has(medida))).toEqual([]);
    // Y todas se ven en la página de muestra, con su nombre bien escrito.
    const muestra = leer(join('app', 'muestra', 'partes', 'medidas.tsx'));
    const mostradas = [...muestra.matchAll(/^ {2}'?(\p{Lu}[\p{L}\d ]*)'?: '/gmu)].map(
      ([, nombre]) =>
        `--${nombre!
          .normalize('NFD')
          .replace(/\p{Mn}/gu, '')
          .toLowerCase()
          .replaceAll(' ', '-')}`,
    );
    expect(mostradas.sort()).toEqual([...new Set(medidas)].sort());
  });
});
