import type { ReactNode } from 'react';
import type { Opciones } from './ejemplos';
import { ConBarra } from './partes/con-barra';
import { Estados } from './partes/estados';
import { Piezas } from './partes/piezas';
import { SinBarra } from './partes/sin-barra';
import { SinEncabezado } from './partes/sin-encabezado';

export type Parte = {
  /** Lo que va después de `/muestra/`. */
  direccion: string;
  nombre: string;
  detalle: string;
  Contenido: (props: { opciones: Opciones }) => ReactNode | Promise<ReactNode>;
};

/**
 * Las partes de la página de muestra, que son también su índice. Para sumar una: su archivo en
 * `partes/` y una línea acá. La marca de instalación de prueba ya la mira la página.
 */
export const PARTES: readonly Parte[] = [
  {
    direccion: 'piezas',
    nombre: 'Piezas sueltas',
    detalle: 'La lista de medidas, y los botones, campos, tablas, ventanas y demás.',
    Contenido: Piezas,
  },
  {
    direccion: 'con-barra',
    nombre: 'Marco con barra',
    detalle: 'El de las pantallas de un establecimiento o una obra.',
    Contenido: ConBarra,
  },
  {
    direccion: 'sin-barra',
    nombre: 'Marco sin barra',
    detalle: 'El de las empresas, la configuración y la agenda general.',
    Contenido: SinBarra,
  },
  {
    direccion: 'sin-encabezado',
    nombre: 'Marco sin encabezado',
    detalle: 'El del ingreso. Va siempre en claro.',
    Contenido: SinEncabezado,
  },
  {
    direccion: 'estados',
    nombre: 'Estados y avisos',
    detalle: 'Vacío, cargando, error, sin acceso, sin conexión y los avisos.',
    Contenido: Estados,
  },
];
