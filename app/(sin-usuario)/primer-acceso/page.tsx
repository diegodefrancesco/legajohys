import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { MarcoSinEncabezado } from '@/componentes/marco/sin-encabezado';
import { Pila } from '@/componentes/piezas/acomodar';
import { obtenerBase } from '@/lib/db/base';
import { alDespertar } from '@/lib/db/conexion';
import { hayUsuarios } from '@/lib/ingreso/usuarios';
import { variablesQueFaltan } from '@/lib/variables';
import { FormularioDelPrimerAcceso } from './formulario';

/** Crea el primer propietario. En cuanto hay un usuario, no existe más. */
export default async function PaginaDelPrimerAcceso() {
  await connection();
  if (variablesQueFaltan().length > 0) redirect('/ingresar');
  if (await alDespertar(() => hayUsuarios(obtenerBase()))) redirect('/ingresar');

  return (
    <MarcoSinEncabezado ancho>
      <Pila>
        <h1>Empezar a usar LegajoHYS</h1>
        <p>
          Vas a crear el primer usuario, que es propietario: puede ver y cambiar todo. Después, los
          demás entran solo si un propietario los invita.
        </p>
        <FormularioDelPrimerAcceso />
      </Pila>
    </MarcoSinEncabezado>
  );
}
