'use client';

import { useSyncExternalStore } from 'react';
import { MODO_INICIAL, type Modo } from '@/lib/aspecto/paletas';

/** Avisa cuando cambia la paleta o el modo, que están en la raíz de la página. */
export function mirarLaRaiz(alCambiar: () => void): () => void {
  const observador = new MutationObserver(alCambiar);
  observador.observe(document.documentElement, { attributeFilter: ['data-paleta', 'data-modo'] });
  return () => observador.disconnect();
}

/** El modo que se ve, y cómo cambiarlo en el momento. Guardarlo es aparte. */
export function useModo(): [Modo, (modo: Modo) => void] {
  const modo = useSyncExternalStore<Modo>(
    mirarLaRaiz,
    () => (document.documentElement.dataset.modo === 'oscuro' ? 'oscuro' : 'claro'),
    () => MODO_INICIAL,
  );
  return [modo, ponerModo];
}

function ponerModo(modo: Modo): void {
  document.documentElement.dataset.modo = modo;
}
