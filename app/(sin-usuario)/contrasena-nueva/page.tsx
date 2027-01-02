import { connection } from 'next/server';
import { MarcoSinEncabezado } from '@/componentes/marco/sin-encabezado';
import { Pila } from '@/componentes/piezas/acomodar';
import { BotonEnlace } from '@/componentes/piezas/boton';
import { Enlace } from '@/componentes/piezas/enlace';
import { sirveElEnlace } from '@/lib/ingreso/olvide';
import { pedirInstalacionLista } from '@/lib/ingreso/quien-es';
import { FormularioDeContrasena } from './formulario';

/** Se abre con el enlace del correo. Mirarla no lo gasta: algunos correos abren los enlaces solos. */
export default async function PaginaDeContrasenaNueva({
  searchParams,
}: PageProps<'/contrasena-nueva'>) {
  await connection();
  const consultora = await pedirInstalacionLista();
  const { clave } = await searchParams;

  return (
    <MarcoSinEncabezado consultora={consultora}>
      <Pila>
        {typeof clave === 'string' && (await sirveElEnlace(clave)) ? (
          <>
            <h1>Elegí otra contraseña</h1>
            <p>Al guardarla se cierran todas tus sesiones, y entrás con la nueva.</p>
            <FormularioDeContrasena clave={clave} />
          </>
        ) : (
          <>
            <h1>Este enlace ya no sirve</h1>
            <p>Dura 1 hora y se usa una sola vez. Si pediste más de uno, sirve solo el último.</p>
            <div>
              <BotonEnlace tipo="principal" href="/olvide-mi-contrasena">
                Pedir otro enlace
              </BotonEnlace>
            </div>
          </>
        )}
        <p>
          <Enlace href="/ingresar">Volver al ingreso</Enlace>
        </p>
      </Pila>
    </MarcoSinEncabezado>
  );
}
