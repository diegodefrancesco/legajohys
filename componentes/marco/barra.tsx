'use client';

import { Dialog } from '@base-ui/react/dialog';
import { X } from 'lucide-react';
import { useEffect } from 'react';
import estilos from './barra.module.css';
import { useBarra } from './estado-de-la-barra';
import { Secciones } from './secciones';
import type { SeccionesDeLaBarra } from './tipos';

/** La barra lateral: una columna en la computadora y un panel en el celular. */
export function Barra(props: SeccionesDeLaBarra) {
  const { estado, panelAbierto, abrirPanel } = useBarra();

  // Si la pantalla se agranda con el panel abierto, se cierra: ahí ya está la columna.
  useEffect(() => {
    if (!panelAbierto) return;
    const grande = window.matchMedia('(width >= 53.75em)');
    const cerrar = () => abrirPanel(false);
    grande.addEventListener('change', cerrar);
    return () => grande.removeEventListener('change', cerrar);
  }, [panelAbierto, abrirPanel]);

  return (
    <>
      <div className={estilos.barra}>
        <div className={estilos.fija}>
          <Secciones {...props} soloIconos={estado === 'contraida'} />
        </div>
      </div>

      <Dialog.Root open={panelAbierto} onOpenChange={(abierto) => abrirPanel(abierto)}>
        <Dialog.Portal>
          <Dialog.Backdrop className={estilos.velo} />
          <Dialog.Popup className={estilos.panel}>
            <div className={estilos.cabeza}>
              <Dialog.Title>Secciones</Dialog.Title>
              <Dialog.Close className={estilos.cerrar} aria-label="Cerrar la barra">
                <X size={22} />
              </Dialog.Close>
            </div>
            <Secciones {...props} alElegir={() => abrirPanel(false)} />
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
