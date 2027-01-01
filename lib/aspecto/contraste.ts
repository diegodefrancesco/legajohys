import { type Color, coloresDe, MODOS, PALETAS } from './paletas';

/** Lo mínimo para que se lea bien (WCAG 2.1, nivel AA). */
const MINIMOS = { texto: 4.5, borde: 3 } as const;

type Par = { que: keyof typeof MINIMOS; encima: Color; fondo: Color };

/** Qué va encima de qué. Al usar una combinación nueva en una pantalla, se suma acá. */
export const PARES: readonly Par[] = [
  ...pares('texto', ['texto', 'enlace'], ['fondo', 'tarjeta', 'suave', 'pasar', 'fila-pasar']),
  ...pares(
    'texto',
    ['texto-secundario', 'vencido-texto'],
    ['fondo', 'tarjeta', 'pasar', 'fila-pasar'],
  ),
  ...pares('texto', ['texto-secundario'], ['tabla-encabezado']),
  ...pares('texto', ['encabezado-texto'], ['encabezado', 'encabezado-pasar', 'encabezado-tarjeta']),
  // Las iniciales del usuario, con los colores al revés.
  ...pares('texto', ['encabezado'], ['encabezado-texto']),
  ...pares('texto', ['blanco'], ['boton', 'boton-pasar', 'rojo', 'rojo-pasar']),
  ...pares('texto', ['tinta'], ['ambar']),
  ...pares('texto', ['vigente-texto'], ['vigente-fondo', 'vigente-pasar']),
  ...pares('texto', ['por-vencer-texto'], ['por-vencer-fondo']),
  ...pares('texto', ['vencido-texto'], ['vencido-fondo']),
  ...pares('texto', ['por-aprobar-texto'], ['por-aprobar-fondo']),
  // El borde de un campo, también con un error.
  ...pares('borde', ['borde-campo', 'vencido-texto'], ['fondo', 'tarjeta']),
  // El recuadro que muestra en qué lugar está el teclado.
  ...pares('borde', ['enlace'], ['fondo', 'tarjeta', 'suave']),
  ...pares('borde', ['encabezado-texto'], ['encabezado']),
  // El punto de los pendientes: el borde, sobre el encabezado; el fondo, sobre las iniciales.
  ...pares('borde', ['vencido-texto'], ['encabezado']),
  ...pares('borde', ['vencido-fondo'], ['encabezado-texto']),
];

function pares(que: Par['que'], encimas: Color[], fondos: Color[]): Par[] {
  return encimas.flatMap((encima) => fondos.map((fondo) => ({ que, encima, fondo })));
}

/** El contraste entre dos colores: de 1 (iguales) a 21 (negro sobre blanco). */
export function contraste(uno: string, otro: string): number {
  const [clara = 0, oscura = 0] = [luminancia(uno), luminancia(otro)].sort((a, b) => b - a);
  return (clara + 0.05) / (oscura + 0.05);
}

function luminancia(color: string): number {
  const [rojo = 0, verde = 0, azul = 0] = [1, 3, 5].map((desde) => {
    const canal = Number.parseInt(color.slice(desde, desde + 2), 16) / 255;
    return canal <= 0.04045 ? canal / 12.92 : ((canal + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * rojo + 0.7152 * verde + 0.0722 * azul;
}

/** Lo que no se lee bien, en palabras. Vacío si todo está bien. */
export function loQueNoSeLee(colores: typeof coloresDe = coloresDe): string[] {
  return PALETAS.flatMap((paleta) =>
    MODOS.flatMap((modo) => {
      const lista = colores(paleta, modo);
      return PARES.flatMap(({ que, encima, fondo }) => {
        const medido = contraste(lista[encima], lista[fondo]);
        if (medido >= MINIMOS[que]) return [];
        return `El ${que} «${encima}» sobre «${fondo}», en la paleta ${paleta} y el modo ${modo}: da ${medido.toFixed(2)} y necesita ${MINIMOS[que]}.`;
      });
    }),
  );
}
