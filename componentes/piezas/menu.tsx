'use client';

import { Menu as Base } from '@base-ui/react/menu';
import type { LucideIcon } from 'lucide-react';
import type { ReactElement, ReactNode } from 'react';
import { Enlace } from './enlace';
import estilos from './menu.module.css';

type Props = {
  boton: ReactElement;
  /** Desde qué lado del botón se abre. Si no entra en la pantalla, se corre solo. */
  desde?: 'izquierda' | 'derecha';
  children: ReactNode;
};

/** Las opciones que se abren con un botón. Se recorre con las flechas. */
export function Menu({ boton, desde = 'izquierda', children }: Props) {
  return (
    <Base.Root modal={false}>
      <Base.Trigger render={boton} />
      <Base.Portal>
        <Base.Positioner
          className={estilos.lugar}
          align={desde === 'izquierda' ? 'start' : 'end'}
          sideOffset={8}
          collisionPadding={8}
        >
          <Base.Popup className={estilos.menu}>{children}</Base.Popup>
        </Base.Positioner>
      </Base.Portal>
    </Base.Root>
  );
}

export function LineaDeMenu() {
  return <Base.Separator className={estilos.linea} />;
}

type PropsDeEntrada = {
  nombre: string;
  Icono: LucideIcon;
  /** A dónde va o qué hace. Sin esto, todavía no anda, y no se dibuja. */
  destino?: { href?: string; alTocar?: () => void };
  /** Algo contra el borde derecho, como un número. */
  alFinal?: ReactNode;
};

export function EntradaDeMenu({ nombre, Icono, destino, alFinal }: PropsDeEntrada) {
  if (!destino) return null;
  const comunes = {
    className: estilos.entrada,
    onClick: destino.alTocar,
    children: (
      <>
        <Icono />
        {nombre}
        {alFinal && <span className={estilos.final}>{alFinal}</span>}
      </>
    ),
  };
  if (!destino.href) return <Base.Item {...comunes} />;
  return <Base.LinkItem {...comunes} closeOnClick render={<Enlace href={destino.href} />} />;
}
