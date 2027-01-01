'use client';

import { useSyncExternalStore } from 'react';
import { Pila } from '@/componentes/piezas/acomodar';
import { Ventana } from '@/componentes/piezas/ventana';

/** El aviso de Chrome de que se puede instalar. Los demás navegadores no lo tienen. */
type AvisoParaInstalar = Event & { prompt: () => Promise<unknown> };

const CON_EL_DEDO = '(pointer: coarse)';
const INSTALADA = '(display-mode: standalone)';

// Llega una sola vez, y puede ser antes de que se abra el menú.
let aviso: AvisoParaInstalar | undefined;
let recienInstalada = false;
const oyentes = new Set<() => void>();
const avisarATodos = () => oyentes.forEach((uno) => uno());

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (evento) => {
    // Sin esto, Chrome muestra su propio cartel, y si se lo cierra el aviso deja de servir.
    evento.preventDefault();
    aviso = evento as AvisoParaInstalar;
  });
  window.addEventListener('appinstalled', () => {
    recienInstalada = true;
    avisarATodos();
  });
}

function escuchar(alCambiar: () => void): () => void {
  const consultas = [CON_EL_DEDO, INSTALADA].map((una) => window.matchMedia(una));
  oyentes.add(alCambiar);
  for (const una of consultas) una.addEventListener('change', alCambiar);
  return () => {
    oyentes.delete(alCambiar);
    for (const una of consultas) una.removeEventListener('change', alCambiar);
  };
}

/** Solo en un celular o una tableta, y nunca adentro de la aplicación ya instalada. */
export function useSePuedeInstalar(): boolean {
  return useSyncExternalStore(
    escuchar,
    () =>
      !recienInstalada &&
      window.matchMedia(CON_EL_DEDO).matches &&
      !window.matchMedia(INSTALADA).matches,
    () => false,
  );
}

/**
 * Le pide al navegador que la instale. Contesta si se pudo pedir: si no, hay que mostrar los
 * pasos. Quien la rechaza en la ventana del navegador ya eligió, y no los necesita.
 */
export async function instalar(): Promise<boolean> {
  if (!aviso) return false;
  // Cada aviso sirve una sola vez.
  const este = aviso;
  aviso = undefined;
  try {
    await este.prompt();
    return true;
  } catch {
    return false;
  }
}

/** Una iPad se presenta como una Mac, pero se usa con el dedo. */
const esDeApple = () => /iPhone|iPad|Macintosh/.test(navigator.userAgent);

export function PasosParaInstalar({ alCerrar }: { alCerrar: () => void }) {
  return (
    <Ventana titulo="Instalar en el celular" abierta alCambiar={alCerrar}>
      <Pila>
        {esDeApple() ? (
          <>
            <p>1. Tocá «Compartir», el cuadrado con una flecha hacia arriba.</p>
            <p>2. Elegí «Agregar a inicio».</p>
            <p>3. Tocá «Agregar».</p>
            <small>Si no ves «Compartir», buscalo en el botón de los tres puntos.</small>
          </>
        ) : (
          <>
            <p>1. Abrí el menú del navegador, el de los tres puntos.</p>
            <p>2. Elegí «Agregar a la pantalla principal».</p>
            <p>3. Si te da a elegir, tocá «Instalar».</p>
          </>
        )}
        <p>LegajoHYS queda con su ícono, y sigue necesitando conexión.</p>
      </Pila>
    </Ventana>
  );
}
