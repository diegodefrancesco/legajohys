import { connection } from 'next/server';
import { MarcoSinEncabezado } from '@/componentes/marco/sin-encabezado';
import { Pila } from '@/componentes/piezas/acomodar';
import { Enlace } from '@/componentes/piezas/enlace';
import { type EstadoDeLaBase, estadoDeLaBase } from '@/lib/db/estado';
import { esInstalacionDePrueba } from '@/lib/instalacion-de-prueba';

const TEXTOS: Record<EstadoDeLaBase, string> = {
  'al-dia': 'La base responde y está al día.',
  'faltan-cambios': 'La base responde, pero no está al día.',
  'no-responde': 'La base no responde.',
};

/** Página provisoria, hasta que exista el ingreso. */
export default async function PaginaProvisoria() {
  // Se arma con cada visita: la marca y la base se miran en el momento.
  await connection();
  const esDePrueba = esInstalacionDePrueba();

  return (
    <MarcoSinEncabezado>
      <Pila>
        <h1>LegajoHYS está en construcción.</h1>
        {esDePrueba && (
          <>
            <p>Instalación de prueba. {TEXTOS[await estadoDeLaBase()]}</p>
            <p>
              <Enlace href="/muestra">Ver la página de muestra</Enlace>
            </p>
            <p>
              <Enlace href="/registro-de-actividad">Ver el registro de actividad</Enlace>
            </p>
          </>
        )}
      </Pila>
    </MarcoSinEncabezado>
  );
}
