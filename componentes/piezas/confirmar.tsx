'use client';

import { AlertDialog } from '@base-ui/react/alert-dialog';
import { type ReactElement, type ReactNode, useRef, useState } from 'react';
import { Boton } from './boton';
import estilos from './confirmar.module.css';
import { Mensaje } from './mensaje';

type Props = {
  /** El botón que abre la ventana. */
  boton: ReactElement;
  /** Qué se borra o se anula: «¿Borrar «Medición de ruido»?». */
  titulo: string;
  /** Lo que ayuda a reconocerlo, y qué pasa después. */
  children: ReactNode;
  /** Lo que dice el botón rojo. Nombra la acción: «Borrar documento», nunca «Aceptar». */
  accion: string;
  alConfirmar: () => void | Promise<void>;
};

/** La ventana que pide confirmar lo que no se deshace. */
export function Confirmar({ boton, titulo, children, accion, alConfirmar }: Props) {
  const [abierta, setAbierta] = useState(false);
  const [trabajando, setTrabajando] = useState(false);
  const [fallo, setFallo] = useState(false);
  const cancelar = useRef<HTMLButtonElement>(null);

  function cambiar(abrir: boolean) {
    // Lo que ya se confirmó no se puede cancelar: la ventana espera a que termine.
    if (trabajando) return;
    setFallo(false);
    setAbierta(abrir);
  }

  async function confirmar() {
    setTrabajando(true);
    setFallo(false);
    try {
      await alConfirmar();
      setAbierta(false);
    } catch {
      setFallo(true);
    } finally {
      setTrabajando(false);
    }
  }

  return (
    <AlertDialog.Root open={abierta} onOpenChange={cambiar}>
      <AlertDialog.Trigger render={boton} />
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className={estilos.velo} />
        <AlertDialog.Viewport className={estilos.lugar}>
          <AlertDialog.Popup className={estilos.ventana} initialFocus={cancelar}>
            <AlertDialog.Title>{titulo}</AlertDialog.Title>
            <AlertDialog.Description render={<div />} className={estilos.detalle}>
              {children}
            </AlertDialog.Description>
            {fallo && <Mensaje tipo="error">No se pudo completar. Probá de nuevo.</Mensaje>}
            <div className={estilos.botones}>
              <Boton ref={cancelar} onClick={() => cambiar(false)}>
                Cancelar
              </Boton>
              <Boton tipo="borrar" trabajando={trabajando} onClick={confirmar}>
                {accion}
              </Boton>
            </div>
          </AlertDialog.Popup>
        </AlertDialog.Viewport>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
