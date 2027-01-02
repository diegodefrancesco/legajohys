'use client';

import { useState } from 'react';
import { Enlace } from '@/componentes/piezas/enlace';
import { Formulario } from '@/componentes/piezas/formulario';
import { Mensaje } from '@/componentes/piezas/mensaje';
import { CampoDeCorreo } from '../campo-de-correo';
import { pedir } from './acciones';

export function PedirElEnlace({ dePrueba }: { dePrueba: boolean }) {
  const [pedido, setPedido] = useState(false);
  if (pedido) {
    return (
      <>
        <Mensaje tipo="bien">
          Si ese correo es de un usuario, le va a llegar un enlace para elegir otra contraseña.
        </Mensaje>
        <p>Dura 1 hora. Si no te llega en unos minutos, buscalo en el correo no deseado.</p>
        {dePrueba && (
          <p>
            Esta es una instalación de prueba: no sale ningún correo.{' '}
            <Enlace href="/correos-de-prueba">Ver los que se habrían mandado</Enlace>
          </p>
        )}
      </>
    );
  }
  return (
    <>
      <p>Escribí tu correo, y te mandamos un enlace para elegir otra.</p>
      <Formulario enviar={pedir} boton="Mandar el enlace" alTerminar={() => setPedido(true)}>
        {(errores) => <CampoDeCorreo error={errores.correo} />}
      </Formulario>
    </>
  );
}
