import { connection } from 'next/server';
import { MarcoSinEncabezado } from '@/componentes/marco/sin-encabezado';
import { Pila } from '@/componentes/piezas/acomodar';
import { Enlace } from '@/componentes/piezas/enlace';
import { Mensaje } from '@/componentes/piezas/mensaje';
import { puedeMandarCorreos } from '@/lib/correo/mandar';
import { pedirInstalacionLista } from '@/lib/ingreso/quien-es';
import { esInstalacionDePrueba } from '@/lib/instalacion-de-prueba';
import { PedirElEnlace } from './formulario';

export default async function PaginaDeOlvide() {
  await connection();
  const consultora = await pedirInstalacionLista();

  return (
    <MarcoSinEncabezado consultora={consultora}>
      <Pila>
        <h1>Olvidé mi contraseña</h1>
        {puedeMandarCorreos() ? (
          <PedirElEnlace dePrueba={esInstalacionDePrueba()} />
        ) : (
          <SinCorreo />
        )}
        <p>
          <Enlace href="/ingresar">Volver al ingreso</Enlace>
        </p>
      </Pila>
    </MarcoSinEncabezado>
  );
}

function SinCorreo() {
  return (
    <>
      <Mensaje tipo="advertencia">
        Este LegajoHYS todavía no puede mandar correos, así que no te puede llegar el enlace.
      </Mensaje>
      <p>
        <strong>Si sos colaborador,</strong> pedile ayuda a un propietario.
      </p>
      <p>
        <strong>Si sos propietario,</strong> podés entrar con una clave de emergencia, que se pone
        en el hosting. Está explicado en la guía de instalación, en «Si olvidaste tu contraseña».
      </p>
    </>
  );
}
