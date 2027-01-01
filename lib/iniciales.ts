/** Las del nombre y el apellido: la primera letra de la primera palabra y la de la última. */
export function iniciales(nombre: string): string {
  const palabras = nombre.trim().split(/\s+/);
  const elegidas = palabras.length > 1 ? [palabras[0]!, palabras.at(-1)!] : palabras;
  return elegidas
    .map((una) => [...una][0] ?? '')
    .join('')
    .toLocaleUpperCase('es-AR');
}
