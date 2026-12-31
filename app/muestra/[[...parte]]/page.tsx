import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { MarcoSinBarra } from '@/componentes/marco/sin-barra';
import { Enlace } from '@/componentes/piezas/enlace';
import { esInstalacionDePrueba } from '@/lib/instalacion-de-prueba';
import { consultoraDe, ICONOS } from '../ejemplos';
import estilos from '../muestra.module.css';
import { PARTES } from '../partes';
import { Controles } from '../selector';

/** Todas las direcciones de la muestra. Existe solo en una instalación de prueba. */
export default async function PaginaDeMuestra({
  params,
  searchParams,
}: PageProps<'/muestra/[[...parte]]'>) {
  await connection();
  // Antes de armar nada: si se mirara más adelante, el contenido viajaría igual.
  if (!esInstalacionDePrueba()) notFound();

  const { parte: [direccion, ...resto] = [] } = await params;
  if (direccion === undefined) return <Indice />;

  const parte = PARTES.find((una) => una.direccion === direccion);
  if (!parte || resto.length > 0) notFound();
  return <parte.Contenido opciones={await searchParams} />;
}

function Indice() {
  return (
    <MarcoSinBarra consultora={consultoraDe('sin-logo')} iconos={ICONOS}>
      <div className={estilos.pila}>
        <h1>Página de muestra</h1>
        <p>Todo lo que las pantallas tienen en común, con datos ficticios.</p>
        <Controles />
        <ul className={estilos.indice}>
          {PARTES.map(({ direccion, nombre, detalle }) => (
            <li key={direccion} className={estilos.tarjeta}>
              <h2>
                <Enlace href={`/muestra/${direccion}`}>{nombre}</Enlace>
              </h2>
              <p>{detalle}</p>
            </li>
          ))}
        </ul>
      </div>
    </MarcoSinBarra>
  );
}
