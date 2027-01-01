'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { type ReactNode, useEffect, useLayoutEffect, useRef } from 'react';
import { seQuedaDondeEstaba, terminarCambioDePantalla } from '@/componentes/piezas/enlace';
import estilos from './marco.module.css';

// Hasta dónde se había bajado en cada dirección. El navegador lo recuerda solo cuando se mueve la
// página entera, y en la computadora se mueve el contenido.
const alturas = new Map<string, number>();
let ultima: string | undefined;
let volviendo = false;

if (typeof window !== 'undefined') {
  window.addEventListener('popstate', () => (volviendo = true));
  // Tocar un enlace es ir a una pantalla, y no volver.
  window.addEventListener('click', () => (volviendo = false), true);
}

/**
 * Lo que va debajo del encabezado. En la computadora se mueve solo esto, y su barra de
 * desplazamiento empieza ahí; en el celular se mueve la página.
 */
export function Desplazable({ children }: { children: ReactNode }) {
  const lugar = useRef<HTMLDivElement>(null);
  const direccion = `${usePathname()}?${useSearchParams()}`;

  // Al volver, queda donde estaba. Al ir a otra pantalla, arranca arriba, salvo que el enlace
  // diga que no: pasar de página en una lista no es ir a otra pantalla.
  useLayoutEffect(() => {
    // Entre dos pantallas con el mismo marco, la franja no se vuelve a crear y no lo avisa.
    terminarCambioDePantalla();
    const seQueda = seQuedaDondeEstaba();
    if (volviendo) lugar.current!.scrollTop = alturas.get(direccion) ?? 0;
    else if (ultima !== undefined && ultima !== direccion && !seQueda) lugar.current!.scrollTop = 0;
    volviendo = false;
    ultima = direccion;
  }, [direccion]);

  // Sin nada elegido, el teclado movería la página, que está quieta.
  useEffect(() => {
    function alApretar(evento: KeyboardEvent) {
      const uno = lugar.current;
      if (!uno || uno.scrollHeight <= uno.clientHeight) return;
      if (document.activeElement !== document.body || evento.defaultPrevented) return;
      if (evento.ctrlKey || evento.altKey || evento.metaKey) return;
      const cuanto = loQueMueve(evento, uno);
      if (cuanto === undefined) return;
      evento.preventDefault();
      uno.scrollBy({ top: cuanto });
    }
    window.addEventListener('keydown', alApretar);
    return () => window.removeEventListener('keydown', alApretar);
  }, []);

  return (
    <div
      ref={lugar}
      className={estilos.columna}
      onScroll={(evento) => {
        if (evento.target === lugar.current) alturas.set(direccion, lugar.current.scrollTop);
      }}
    >
      {children}
    </div>
  );
}

function loQueMueve({ key, shiftKey }: KeyboardEvent, uno: HTMLElement): number | undefined {
  const pantalla = uno.clientHeight * 0.9;
  switch (key) {
    case 'ArrowDown':
      return 40;
    case 'ArrowUp':
      return -40;
    case 'PageDown':
      return pantalla;
    case 'PageUp':
      return -pantalla;
    case ' ':
      return shiftKey ? -pantalla : pantalla;
    case 'Home':
      return -uno.scrollHeight;
    case 'End':
      return uno.scrollHeight;
  }
}
