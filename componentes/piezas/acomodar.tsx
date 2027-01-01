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

/**
 * Los campos de un formulario o de un filtro. En el celular van de a uno, y en los otros tamaños,
 * de a dos. Con `hasta={4}`, en la computadora van de a cuatro si entran cómodos, y con
 * `hasta={1}`, siempre de a uno.
 */
export function Campos({ hasta = 2, children }: Props & { hasta?: 1 | 2 | 4 }) {
  if (hasta === 1) return <Pila>{children}</Pila>;
  return (
    <div className={estilos['lugar-de-los-campos']}>
      <div className={`${estilos.campos} ${hasta === 4 ? estilos['hasta-4'] : ''}`}>{children}</div>
    </div>
  );
}

/** Un recuadro, con lo de adentro uno debajo del otro. */
export function Tarjeta({ children }: Props) {
  return <section className={estilos.tarjeta}>{children}</section>;
}
