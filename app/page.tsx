import { connection } from 'next/server';
import { Vacio } from '@/componentes/estados/vacio';
import { MarcoSinBarra } from '@/componentes/marco/sin-barra';
import { Fila, Pila } from '@/componentes/piezas/acomodar';
import { Enlace } from '@/componentes/piezas/enlace';
import { pedirUsuario } from '@/lib/ingreso/quien-es';
import { esInstalacionDePrueba } from '@/lib/instalacion-de-prueba';
import { datosDelMarco } from '@/lib/marco/datos';

export default async function PaginaDeInicio() {
  await connection();
  const marco = await datosDelMarco(await pedirUsuario());

  return (
    <MarcoSinBarra {...marco}>
      <Pila>
        <h1>Inicio</h1>
        <Vacio
          titulo="Todavía no hay empresas"
          detalle="Acá van a estar las empresas a las que les llevás la documentación."
        />
        {esInstalacionDePrueba() && (
          <Fila>
            Instalación de prueba:
            <Enlace href="/muestra">Página de muestra</Enlace>
            <Enlace href="/correos-de-prueba">Correos de prueba</Enlace>
          </Fila>
        )}
      </Pila>
    </MarcoSinBarra>
  );
}
