import type { ReactNode } from 'react';
import estilos from './acomodar.module.css';

type Props = { children: ReactNode };

/** Uno debajo del otro. Separa todo lo que lleva una pantalla. */
export function Pila({ children }: Props) {
  return <div className={estilos.pila}>{children}</div>;
}

/** Uno al lado del otro. Lo que no entra sigue abajo. */
export function Fila({ children }: Props) {
  return <div className={estilos.fila}>{children}</div>;
}

/** Un recuadro, con lo de adentro uno debajo del otro. */
export function Tarjeta({ children }: Props) {
  return <section className={estilos.tarjeta}>{children}</section>;
}
