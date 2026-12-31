'use client';

import { LoaderCircle } from 'lucide-react';
import type { ComponentProps, MouseEvent } from 'react';
import estilos from './boton.module.css';

export type TipoDeBoton = 'principal' | 'comun' | 'borrar';

type Props = Omit<ComponentProps<'button'>, 'className' | 'style' | 'disabled'> & {
  /** `borrar` va solo para lo que no se deshace: borrar y anular. */
  tipo?: TipoDeBoton;
  /** Mientras trabaja no se puede tocar de nuevo, tampoco con Enter desde un campo. */
  trabajando?: boolean;
};

export function Boton({
  tipo = 'comun',
  trabajando = false,
  type = 'button',
  onClick,
  children,
  ...resto
}: Props) {
  function alTocar(evento: MouseEvent<HTMLButtonElement>) {
    if (trabajando) {
      evento.preventDefault();
      evento.stopPropagation();
      return;
    }
    onClick?.(evento);
  }

  return (
    <button
      {...resto}
      type={type}
      className={`${estilos.boton} ${estilos[tipo]}`}
      // Así, y no con «disabled», para que quien usa el teclado no pierda el lugar.
      aria-disabled={trabajando || undefined}
      onClick={alTocar}
    >
      {trabajando && <LoaderCircle className={estilos.girando} size={18} />}
      {children}
      {trabajando && <span className="solo-para-escuchar">, trabajando</span>}
    </button>
  );
}
