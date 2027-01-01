/** Las clases de cosas que se anotan, con el nombre que se ve en la pantalla. */
export const CLASES = {
  acceso: 'Ingresos y accesos negados',
  descarga: 'Descargas',
  cambio: 'Cambios',
  borrado: 'Borrados y anulaciones',
} as const;

export type Clase = keyof typeof CLASES;

export function esClase(texto: string): texto is Clase {
  return Object.hasOwn(CLASES, texto);
}
