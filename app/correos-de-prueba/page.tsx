import { notFound, redirect } from 'next/navigation';
import { connection } from 'next/server';
import { MarcoSinEncabezado } from '@/componentes/marco/sin-encabezado';
import { Pila } from '@/componentes/piezas/acomodar';
import { Enlace } from '@/componentes/piezas/enlace';
import { esInstalacionDePrueba } from '@/lib/instalacion-de-prueba';
import { variablesQueFaltan } from '@/lib/variables';
import { VerLosCorreos } from './correos';

/** Los correos que se habrían mandado. Existe solo en una instalación de prueba. */
export default async function PaginaDeCorreosDePrueba() {
  await connection();
  if (!esInstalacionDePrueba()) notFound();
  if (variablesQueFaltan().length > 0) redirect('/ingresar');

  return (
    <MarcoSinEncabezado ancho>
      <Pila>
        <h1>Correos de prueba</h1>
        <p>
          Esta instalación no manda correos: los guarda acá. Se ven los últimos 50, con la clave de
          la tarea diaria.
        </p>
        <VerLosCorreos />
        <p>
          <Enlace href="/ingresar">Volver al ingreso</Enlace>
        </p>
      </Pila>
    </MarcoSinEncabezado>
  );
}
