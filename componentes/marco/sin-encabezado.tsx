import type { ReactNode } from 'react';
import estilos from './marco.module.css';
import { Pie } from './pie';
import { Techo } from './techo';
import type { Consultora } from './tipos';

/**
 * El marco de las pantallas sin usuario, con su contenido en un recuadro al medio. Va siempre en claro, también en sus ventanas y sus
 * avisos: nadie eligió el modo.
 */
export function MarcoSinEncabezado({
  consultora,
  ancho = false,
  children,
}: {
  consultora?: Consultora;
  /** Para un formulario largo: los campos entran de a dos. */
  ancho?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={estilos.marco} data-siempre-claro>
      <Techo />
      <main className={`${estilos.contenido} ${estilos.centrado}`}>
        <div className={`${estilos.recuadro} ${ancho ? estilos.ancho : ''}`}>{children}</div>
      </main>
      <Pie consultora={consultora} />
    </div>
  );
}
