'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useOffline } from 'next/offline';
import type { ComponentProps, ReactNode } from 'react';
import estilos from './enlace.module.css';

// Si hay un cambio de pantalla en camino. Vale para toda la página, y no para cada enlace,
// porque el que se tocó puede no estar más: el menú del celular se cierra al elegir.
let enCamino = false;
// Si el último enlace que se tocó deja la pantalla a la altura en la que estaba.
let seQueda = false;

/** Si el cambio que acaba de terminar no tiene que ir arriba. Vale una sola vez. */
export function seQuedaDondeEstaba(): boolean {
  const respuesta = seQueda;
  seQueda = false;
  return respuesta;
}

/** Un cambio de pantalla terminó: ya no hay nada que cancelar. */
export function terminarCambioDePantalla(): void {
  enCamino = false;
}

/**
 * Deja sin efecto el cambio de pantalla que quedó esperando la conexión. Sin esto, al volver la
 * señal la pantalla cambiaría sola y se perdería lo escrito.
 */
export function cancelarCambioDePantalla(): void {
  if (!enCamino) return;
  enCamino = false;
  seQueda = false;
  // Para Next.js, esto es ir a la dirección en la que ya se está: descarta lo pendiente, no
  // consulta al servidor y no toca lo que hay en la pantalla.
  window.history.replaceState(null, '', window.location.href);
}

/**
 * Ir a otra dirección sin que se toque un enlace, como al aplicar un filtro. Tiene el mismo
 * cuidado: sin conexión no hace nada. La pantalla queda a la altura en la que estaba.
 */
export function useIrA(): (href: string) => void {
  const sinConexion = useOffline();
  const router = useRouter();
  return (href) => {
    if (sinConexion) return;
    enCamino = true;
    seQueda = true;
    router.push(href, { scroll: false });
  };
}

type Props = Omit<ComponentProps<typeof Link>, 'style' | 'prefetch' | 'onNavigate'> & {
  href: string;
  /** Con `false`, la pantalla queda a la altura en la que estaba. */
  scroll?: boolean;
};

/**
 * El enlace de todas las pantallas. Sin conexión no hace nada, para que un toque no borre lo que
 * se está escribiendo.
 */
export function Enlace({ className = estilos.enlace, ...resto }: Props) {
  const sinConexion = useOffline();
  return (
    <Link
      {...resto}
      className={className}
      // Sin adelantarse: cada enlace a la vista haría una consulta al servidor.
      prefetch={false}
      onNavigate={(evento) => {
        if (sinConexion) evento.preventDefault();
        else {
          enCamino = true;
          seQueda = resto.scroll === false;
        }
      }}
    />
  );
}

/** Dos enlaces sueltos, uno debajo del otro, tan juntos como dos renglones. */
export function EnlacesJuntos({ children }: { children: ReactNode }) {
  return <div className={estilos.juntos}>{children}</div>;
}
