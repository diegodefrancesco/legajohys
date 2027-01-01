import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { FaltaVariable } from '@/componentes/estados/falta-variable';
import { MarcoSinEncabezado } from '@/componentes/marco/sin-encabezado';
import { Pila } from '@/componentes/piezas/acomodar';
import { Enlace } from '@/componentes/piezas/enlace';
import { pedirInstalacionLista } from '@/lib/ingreso/quien-es';
import { claveDeEmergencia } from '@/lib/variables';
import { FormularioDeEmergencia } from './formulario';

/** Existe solo mientras la clave esté puesta en el hosting. */
export default async function PaginaDeEmergencia() {
  await connection();
  const puesta = claveDeEmergencia();
  if (puesta === 'no-esta') notFound();
  const consultora = await pedirInstalacionLista();
  if (puesta === 'corta') {
    return (
      <MarcoSinEncabezado consultora={consultora}>
        <FaltaVariable
          faltan={[
            {
              variable: 'CLAVE_DE_EMERGENCIA',
              problema: 'Es muy corta. Tiene que tener 20 caracteres o más.',
            },
          ]}
        />
        <p>
          <Enlace href="/ingresar">Volver al ingreso</Enlace>
        </p>
      </MarcoSinEncabezado>
    );
  }

  return (
    <MarcoSinEncabezado consultora={consultora}>
      <Pila>
        <h1>Entrar con la clave de emergencia</h1>
        <p>
          Es solo para propietarios. Cada clave sirve una vez: cuando entres, borrala de tu hosting.
        </p>
        <FormularioDeEmergencia />
        <p>
          <Enlace href="/ingresar">Volver al ingreso</Enlace>
        </p>
      </Pila>
    </MarcoSinEncabezado>
  );
}
