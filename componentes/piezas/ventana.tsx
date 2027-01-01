'use client';

import { Dialog } from '@base-ui/react/dialog';
import { X } from 'lucide-react';
import type { ReactElement, ReactNode, RefObject } from 'react';
import estilos from './ventana.module.css';

type Props = {
  /** El botón que la abre. */
  boton?: ReactElement;
  titulo: string;
  children: ReactNode;
  /** Solo si la pantalla la tiene que abrir o cerrar, por ejemplo después de guardar. */
  abierta?: boolean;
  alCambiar?: (abrir: boolean) => void;
};

/** Una ventana sobre la pantalla. Para borrar o anular está `Confirmar`. */
export function Ventana({ boton, titulo, children, abierta, alCambiar }: Props) {
  return (
    <Dialog.Root open={abierta} onOpenChange={(abrir) => alCambiar?.(abrir)}>
      {boton && <Dialog.Trigger render={boton} />}
      <CuadroDeVentana titulo={titulo} cruz>
        {children}
      </CuadroDeVentana>
    </Dialog.Root>
  );
}

/** Lo que tienen en común todas las ventanas. Las pantallas usan `Ventana` o `Confirmar`. */
export function CuadroDeVentana({
  titulo,
  cruz = false,
  focoInicial,
  children,
}: {
  titulo: string;
  cruz?: boolean;
  focoInicial?: RefObject<HTMLElement | null>;
  children: ReactNode;
}) {
  return (
    <Dialog.Portal>
      <Velo />
      <Dialog.Viewport className={estilos.lugar}>
        <Dialog.Popup className={estilos.ventana} initialFocus={focoInicial}>
          <div className={estilos.cabeza}>
            <Dialog.Title>{titulo}</Dialog.Title>
            {cruz && <CruzParaCerrar nombre="Cerrar la ventana" />}
          </div>
          {children}
        </Dialog.Popup>
      </Dialog.Viewport>
    </Dialog.Portal>
  );
}

/**
 * Oscurece y desenfoca la pantalla que queda atrás. Con `sinElEncabezado`, a ese no lo cambia,
 * pero tocarlo cierra igual.
 */
export function Velo({ sinElEncabezado = false }: { sinElEncabezado?: boolean }) {
  return (
    <Dialog.Backdrop
      className={`${estilos.velo} ${sinElEncabezado ? estilos['sin-el-encabezado'] : ''}`}
    />
  );
}

export function CruzParaCerrar({ nombre }: { nombre: string }) {
  return (
    <Dialog.Close className="solo-icono" aria-label={nombre}>
      <X />
    </Dialog.Close>
  );
}
