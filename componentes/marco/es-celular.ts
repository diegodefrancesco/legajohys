'use client';

import { useSyncExternalStore } from 'react';

const CELULAR = '(width < 48em)';

function avisarSiCambia(avisar: () => void): () => void {
  const consulta = window.matchMedia(CELULAR);
  consulta.addEventListener('change', avisar);
  return () => consulta.removeEventListener('change', avisar);
}

/** Si la pantalla tiene el tamaño de un celular. El servidor no lo sabe: ahí dice que no. */
export function useEsCelular(): boolean {
  return useSyncExternalStore(
    avisarSiCambia,
    () => window.matchMedia(CELULAR).matches,
    () => false,
  );
}
