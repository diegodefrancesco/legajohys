'use client';

import { WifiOff } from 'lucide-react';
import { usePathname, useSearchParams } from 'next/navigation';
import { useOffline } from 'next/offline';
import { useEffect, useRef } from 'react';
import { cancelarCambioDePantalla, terminarCambioDePantalla } from '@/componentes/piezas/enlace';
import estilos from './franja.module.css';

/** Cómo se ve la franja. La de verdad es `Franja`, que aparece y se va sola. */
export function DibujoDeLaFranja() {
  return (
    <p className={estilos.franja} data-franja>
      <WifiOff />
      Sin conexión
    </p>
  );
}

export function Franja() {
  const sinConexion = useOffline();
  const lugar = useRef<HTMLDivElement>(null);
  const direccion = `${usePathname()}?${useSearchParams()}`;

  // Si cambió la dirección, el cambio de pantalla ya terminó. La franja está en todos los marcos.
  useEffect(() => terminarCambioDePantalla(), [direccion]);

  useEffect(() => {
    if (!sinConexion) return;
    cancelarCambioDePantalla();
    if (lugar.current) destaparLoQueSeEscribe(lugar.current);
  }, [sinConexion]);

  return (
    <div ref={lugar} role="status">
      {sinConexion && <DibujoDeLaFranja />}
    </div>
  );
}

/** Si la franja quedó encima del campo en el que se escribe, baja la pantalla lo que falta. */
function destaparLoQueSeEscribe(franja: HTMLElement): void {
  const campo = document.activeElement;
  if (!campo?.matches('input, textarea, select, [contenteditable]')) return;
  const tapado = franja.getBoundingClientRect().bottom - campo.getBoundingClientRect().top;
  if (tapado > 0) window.scrollBy({ top: -tapado - 8 });
}
