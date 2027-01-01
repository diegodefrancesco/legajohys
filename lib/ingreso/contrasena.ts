import { CONTRASENAS_COMUNES } from './contrasenas-comunes';

const MINIMO = 8;
export const MAXIMO = 128;

/** Lo que alguien probaría primero. Lo que todavía no se sabe puede faltar. */
export type LoObvio = {
  consultora?: string;
  nombre?: string;
  apellido?: string;
  correo?: string;
};

/**
 * Dice por qué no sirve una contraseña, o nada si sirve. No pide mayúsculas, números ni símbolos:
 * lo que la hace difícil es que sea larga.
 */
export function revisarContrasena(contrasena: string, obvio: LoObvio = {}): string | undefined {
  // Primero la más larga, para no calcular nada con un texto enorme.
  if (contrasena.length > MAXIMO) return `Puede tener hasta ${MAXIMO} caracteres.`;
  if (contarLetras(contrasena) < MINIMO) return `Tiene que tener ${MINIMO} caracteres o más.`;
  if (CONTRASENAS_COMUNES.has(contrasena.toLowerCase())) {
    return 'Es una de las más usadas, y son las primeras que se prueban. Elegí otra.';
  }
  if (contarLetras(sinLoObvio(contrasena, obvio)) < MINIMO) {
    return `Es fácil de adivinar: sin tu nombre, tu correo, el nombre de la consultora ni «LegajoHYS», le quedan menos de ${MINIMO} caracteres. Sumale otras palabras.`;
  }
  return undefined;
}

const contarLetras = (texto: string) => [...texto].length;

/** «Mate Río» y «mate rio» son lo mismo para quien la quiere adivinar. */
function simplificar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/\p{Mn}/gu, '')
    .toLowerCase();
}

function sinLoObvio(contrasena: string, { consultora, nombre, apellido, correo }: LoObvio): string {
  const enteros = [consultora, nombre, apellido, correo, 'legajohys'].flatMap((uno) =>
    uno ? [simplificar(uno).trim()] : [],
  );
  const palabras = enteros
    .flatMap((uno) => [uno, ...uno.split(/[^\p{L}\p{N}]+/u)])
    // Una de una o dos letras, como «de», aparece adentro de cualquier otra.
    .filter((una) => una.length >= 3)
    .sort((una, otra) => otra.length - una.length);
  return palabras
    .reduce((queda, palabra) => queda.replaceAll(palabra, ''), simplificar(contrasena))
    .trim();
}
