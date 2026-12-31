import type { ReactNode } from 'react';
import estilos from './marco.module.css';
import { PieDeLaConsultora } from './pie';
import { Techo } from './techo';
import type { Consultora } from './tipos';

/**
 * El marco de las pantallas sin usuario. Va siempre en claro, también en sus ventanas y sus
 * avisos: nadie eligió el modo.
 */
export function MarcoSinEncabezado({
  consultora,
  children,
}: {
  consultora?: Consultora;
  children: ReactNode;
}) {
  return (
    <div className={estilos.marco} data-siempre-claro>
      <Techo />
      <main className={`${estilos.contenido} ${estilos.angosto}`}>{children}</main>
      <PieDeLaConsultora consultora={consultora} />
    </div>
  );
}
