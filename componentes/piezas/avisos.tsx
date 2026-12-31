'use client';

import { Toast } from '@base-ui/react/toast';
import { CircleCheck, X } from 'lucide-react';
import type { ReactNode } from 'react';
import estilos from './avisos.module.css';

const avisos = Toast.createToastManager();

/**
 * Avisa de algo que ya se hizo, como «Se guardó». Se va solo: un error que hay que corregir no
 * va acá, sino al lado de su campo.
 */
export function avisar(texto: string): void {
  avisos.add({ title: texto });
}

/** Guarda los avisos mientras se cambia de pantalla. Va una sola vez, alrededor de todo. */
export function ProveedorDeAvisos({ children }: { children: ReactNode }) {
  return (
    <Toast.Provider toastManager={avisos} timeout={5_000} limit={3}>
      {children}
    </Toast.Provider>
  );
}

/** Dónde salen: lo pone cada marco, debajo del encabezado y de la franja. */
export function LugarDeLosAvisos() {
  const { toasts } = Toast.useToastManager();
  return (
    <Toast.Viewport className={estilos.lugar} aria-label="Avisos">
      {toasts.map((aviso) => (
        <Toast.Root key={aviso.id} toast={aviso} className={estilos.aviso} swipeDirection="up">
          <CircleCheck size={18} />
          <Toast.Title render={<p />} className={estilos.texto} />
          {/* La librería lo esconde del lector de pantalla hasta que se entra al aviso. */}
          <Toast.Close className={estilos.cerrar} aria-label="Cerrar el aviso" aria-hidden={false}>
            <X size={18} />
          </Toast.Close>
        </Toast.Root>
      ))}
    </Toast.Viewport>
  );
}
