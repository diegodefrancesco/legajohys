'use client';

import { Dialog } from '@base-ui/react/dialog';
import { useEffect } from 'react';
import { CruzParaCerrar, Velo } from '@/componentes/piezas/ventana';
import estilos from './barra.module.css';
import { useBarra } from './estado-de-la-barra';
import { Secciones } from './secciones';
import type { SeccionesDeLaBarra } from './tipos';

/**
 * La barra lateral. En la computadora es una columna; en el celular, un panel que se abre; y en la
 * tableta, una columna con los íconos y el mismo panel, que se abre por encima.
 */
export function Barra(props: SeccionesDeLaBarra) {
  const { estado, panelAbierto, abrirPanel } = useBarra();
  const contraida = estado === 'contraida';

  // Si la pantalla pasa a la de una computadora con el panel abierto, se cierra: ya está la columna.
  useEffect(() => {
    if (!panelAbierto) return;
    const grande = window.matchMedia('(width >= 64em)');
    const cerrar = () => abrirPanel(false);
    grande.addEventListener('change', cerrar);
    return () => grande.removeEventListener('change', cerrar);
  }, [panelAbierto, abrirPanel]);

  return (
    <>
      {/* El servidor no sabe el tamaño: manda las dos, y los estilos muestran una. */}
      {!contraida && (
        <div className={`${estilos.barra} ${estilos['de-la-computadora']}`}>
          <Secciones {...props} />
        </div>
      )}
      <div
        className={`${estilos.barra} ${estilos.contraida} ${contraida ? '' : estilos['de-la-tableta']}`}
      >
        <Secciones {...props} soloIconos />
      </div>

      <Dialog.Root open={panelAbierto} onOpenChange={(abierto) => abrirPanel(abierto)}>
        <Dialog.Portal>
          <Velo sinElEncabezado />
          <Dialog.Popup className={estilos.panel}>
            <Dialog.Title className="solo-para-escuchar">Secciones</Dialog.Title>
            <Secciones
              {...props}
              cruz={<CruzParaCerrar nombre="Cerrar la barra" />}
              alElegir={() => abrirPanel(false)}
            />
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
