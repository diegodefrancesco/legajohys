/**
 * Todos los colores de LegajoHYS. Las pantallas los piden por su uso («el color del botón») y
 * nunca por su número: así, sumar una paleta no toca ninguna pantalla.
 *
 * Al cambiar algo acá, `pnpm colores` vuelve a escribir el archivo de estilos.
 */
export const PALETAS = ['verde', 'azul', 'bordo', 'violeta', 'grafito'] as const;
export const MODOS = ['claro', 'oscuro'] as const;

export type Paleta = (typeof PALETAS)[number];
export type Modo = (typeof MODOS)[number];

export const PALETA_INICIAL: Paleta = 'verde';
export const MODO_INICIAL: Modo = 'claro';

/** Los que cambian con la paleta. */
type ColoresDePaleta = Record<
  'encabezado' | 'encabezado-texto' | 'boton' | 'boton-pasar' | 'suave' | 'enlace',
  string
>;

const DE_CADA_PALETA: Record<Paleta, Record<Modo, ColoresDePaleta>> = {
  verde: {
    claro: paleta('#CCE0D8', '#114433', '#007744', '#006644', '#E6F3ED', '#007744'),
    oscuro: paleta('#114433', '#CCE0D8', '#007744', '#006644', '#1B332A', '#5CC79A'),
  },
  azul: {
    claro: paleta('#CCDAEB', '#112B4D', '#1155AA', '#0F4488', '#E6EEF8', '#1155AA'),
    oscuro: paleta('#112B4D', '#CCDAEB', '#1F63BA', '#1155AA', '#1C2C42', '#8AB8F0'),
  },
  bordo: {
    claro: paleta('#EFD5DA', '#4A1822', '#8A2438', '#701C2D', '#F8EAEC', '#8A2438'),
    oscuro: paleta('#4A1822', '#EFD5DA', '#982C42', '#7E2235', '#3D2026', '#F2A0AD'),
  },
  violeta: {
    claro: paleta('#DCD3EC', '#32234F', '#6644AA', '#553399', '#EFEAF8', '#6644AA'),
    oscuro: paleta('#32234F', '#DCD3EC', '#7350BA', '#6644AA', '#2D2541', '#BDA5EE'),
  },
  grafito: {
    claro: paleta('#D5D8DD', '#26292E', '#3F4B5B', '#2E3846', '#ECEEF1', '#3F4B5B'),
    oscuro: paleta('#343A43', '#DDE0E5', '#586880', '#4A586D', '#2B3038', '#AFBDD0'),
  },
};

function paleta(
  encabezado: string,
  encabezadoTexto: string,
  boton: string,
  botonPasar: string,
  suave: string,
  enlace: string,
): ColoresDePaleta {
  return {
    encabezado,
    'encabezado-texto': encabezadoTexto,
    boton,
    'boton-pasar': botonPasar,
    suave,
    enlace,
  };
}

/** Iguales en todas las paletas y en los dos modos. */
const SIEMPRE_IGUALES = {
  /** El texto de los botones de color, y el recuadro del logo en oscuro. */
  blanco: '#FFFFFF',
  /** El texto sobre el ámbar, y lo que oscurece la pantalla detrás de una ventana. */
  tinta: '#222222',
  /** Solo para el aviso «Sin conexión». */
  ambar: '#FFCC22',
  /** Solo para lo que no se deshace: borrar y anular. */
  rojo: '#CC3333',
  'rojo-pasar': '#AA2222',
};

/** Iguales en todas las paletas, con una versión para cada modo. */
const DE_CADA_MODO = {
  claro: {
    fondo: '#F8F8F8',
    tarjeta: '#FFFFFF',
    texto: '#222222',
    'texto-secundario': '#555555',
    'borde-campo': '#888888',
    linea: '#DDDDDD',
    'vigente-fondo': '#DDFFEE',
    'vigente-texto': '#005533',
    'por-vencer-fondo': '#FFEEBB',
    'por-vencer-texto': '#664400',
    'vencido-fondo': '#FFDDCC',
    'vencido-texto': '#883300',
    'por-aprobar-fondo': '#EEEEEE',
    'por-aprobar-texto': '#444444',
  },
  oscuro: {
    fondo: '#17191A',
    tarjeta: '#212425',
    texto: '#ECEEEE',
    'texto-secundario': '#A9B0B2',
    'borde-campo': '#7C8386',
    linea: '#363B3D',
    'vigente-fondo': '#0F3D2A',
    'vigente-texto': '#8FE8BD',
    'por-vencer-fondo': '#4A3608',
    'por-vencer-texto': '#FFD97A',
    'vencido-fondo': '#552310',
    'vencido-texto': '#FFB899',
    'por-aprobar-fondo': '#3A3E40',
    'por-aprobar-texto': '#D5D9DA',
  },
} satisfies Record<Modo, Record<string, string>>;

export type Colores = ColoresDePaleta & typeof SIEMPRE_IGUALES & (typeof DE_CADA_MODO)['claro'];
export type Color = keyof Colores;

export function coloresDe(paletaElegida: Paleta, modo: Modo): Colores {
  return { ...DE_CADA_PALETA[paletaElegida][modo], ...SIEMPRE_IGUALES, ...DE_CADA_MODO[modo] };
}

/** El archivo de estilos con todos los colores, que se escribe con `pnpm colores`. */
export function estilosDeLosColores(): string {
  // Una pantalla sin usuario va siempre en claro, también en sus ventanas y sus avisos.
  const oscuro = "[data-modo='oscuro']:not(:has([data-siempre-claro]))";
  const reglas = [
    regla(':root', { ...SIEMPRE_IGUALES, ...DE_CADA_MODO.claro }, 'light'),
    regla(`:root${oscuro}`, DE_CADA_MODO.oscuro, 'dark'),
    ...PALETAS.flatMap((nombre) => [
      regla(`:root[data-paleta='${nombre}']`, DE_CADA_PALETA[nombre].claro),
      regla(`:root[data-paleta='${nombre}']${oscuro}`, DE_CADA_PALETA[nombre].oscuro),
    ]),
  ];
  return `/* Este archivo se genera con «pnpm colores». La lista está en lib/aspecto/paletas.ts. */\n${reglas.join('\n')}`;
}

function regla(selector: string, colores: Record<string, string>, esquema?: string): string {
  const lineas = Object.entries(colores).map(([nombre, color]) => `  --${nombre}: ${color};`);
  if (esquema) lineas.unshift(`  color-scheme: ${esquema};`);
  return `${selector} {\n${lineas.join('\n')}\n}\n`;
}
