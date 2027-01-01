'use client';

import type { ReactNode } from 'react';
import { Enlace } from '@/componentes/piezas/enlace';
import type { Destino } from './tipos';

type Props = {
  destino: Destino;
  className?: string;
  /** El nombre, si lo que se ve no alcanza. */
  nombre?: string;
  title?: string;
  elegida?: boolean;
  alElegir?: () => void;
  children: ReactNode;
};

/** Un enlace o un botón, según a dónde lleve. */
export function Tocable({
  destino: { href, alTocar },
  className,
  nombre,
  title,
  elegida,
  alElegir,
  children,
}: Props) {
  const comunes = {
    className,
    title,
    'aria-label': nombre,
    'aria-current': elegida ? ('page' as const) : undefined,
    onClick: () => {
      alTocar?.();
      alElegir?.();
    },
  };
  if (href) {
    return (
      <Enlace href={href} {...comunes}>
        {children}
      </Enlace>
    );
  }
  return (
    <button type="button" {...comunes}>
      {children}
    </button>
  );
}
