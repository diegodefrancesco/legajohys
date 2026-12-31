import { connection } from 'next/server';
import { MarcoSinEncabezado } from '@/componentes/marco/sin-encabezado';
import { Enlace } from '@/componentes/piezas/enlace';
import { type EstadoDeLaBase, estadoDeLaBase } from '@/lib/db/estado';
import { esInstalacionDePrueba } from '@/lib/instalacion-de-prueba';
import estilos from './provisoria.module.css';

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
      <div className={estilos.provisoria}>
        <h1>LegajoHYS está en construcción.</h1>
        {esDePrueba && (
          <>
            <p>Instalación de prueba. {TEXTOS[await estadoDeLaBase()]}</p>
            <p>
              <Enlace href="/muestra">Ver la página de muestra</Enlace>
            </p>
          </>
        )}
      </div>
    </MarcoSinEncabezado>
  );
}
