import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { Cargando } from '@/componentes/estados/cargando';
import { Vacio } from '@/componentes/estados/vacio';
import { MarcoSinBarra } from '@/componentes/marco/sin-barra';
import { Pila } from '@/componentes/piezas/acomodar';
import { BotonEnlace } from '@/componentes/piezas/boton';
import { Filtros } from '@/componentes/piezas/filtros';
import { Momento } from '@/componentes/piezas/momento';
import { Paginador } from '@/componentes/piezas/paginador';
import { FilaQueAbre, Tabla } from '@/componentes/piezas/tabla';
import { buscarActividad } from '@/lib/actividad/buscar';
import { CLASES } from '@/lib/actividad/clases';
import { errorDeFechas, type Filtros as Puestos, leerFiltros } from '@/lib/actividad/filtros';
import { mostrarEntrada } from '@/lib/actividad/mostrar';
import { esInstalacionDePrueba } from '@/lib/instalacion-de-prueba';
import { POR_PAGINA } from '@/lib/paginas';
import { Detalle } from './detalle';
import { SiFalla } from './si-falla';

const DIRECCION = '/registro-de-actividad';

type Direccion = PageProps<'/registro-de-actividad'>['searchParams'];

/** Quién hizo qué y cuándo. Hasta que haya usuarios, existe solo en una instalación de prueba. */
export default async function PaginaDelRegistro({
  searchParams,
}: PageProps<'/registro-de-actividad'>) {
  await connection();
  // Antes de armar nada y de consultar la base: si se mirara más adelante, los datos viajarían igual.
  if (!esInstalacionDePrueba()) notFound();

  return (
    <MarcoSinBarra consultora={{ nombre: 'LegajoHYS' }}>
      <Pila>
        <h1>Registro de actividad</h1>
        <SiFalla>
          <Suspense fallback={<Cargando />}>
            <Registro searchParams={searchParams} />
          </Suspense>
        </SiFalla>
      </Pila>
    </MarcoSinBarra>
  );
}

/** La de una página de la lista, con los mismos filtros. */
function direccionDe(filtros: Puestos, pagina: number): string {
  const puestos = Object.entries(filtros).filter((uno): uno is [string, string] => !!uno[1]);
  return `${DIRECCION}?${new URLSearchParams([...puestos, ['pagina', `${pagina}`]])}`;
}

async function Registro({ searchParams }: { searchParams: Direccion }) {
  const pedido = await searchParams;
  const { filas, total, pagina, quienes, filtros } = await buscarActividad({
    filtros: leerFiltros(pedido),
    pagina: pedido.pagina,
  });
  if (quienes.length === 0) {
    return (
      <Vacio
        titulo="Todavía no hay actividad"
        detalle="Acá va a quedar quién hizo cada cosa y cuándo."
      />
    );
  }

  return (
    <>
      <Filtros
        nombre="Filtros del registro"
        direccion={DIRECCION}
        campos={[
          { tipo: 'fecha', nombre: 'Desde', en: 'desde', valor: filtros.desde },
          {
            tipo: 'fecha',
            nombre: 'Hasta',
            en: 'hasta',
            valor: filtros.hasta,
            error: errorDeFechas(filtros),
          },
          {
            tipo: 'lista',
            nombre: 'Quién',
            en: 'quien',
            valor: filtros.quien,
            todos: 'Todos',
            opciones: quienes,
          },
          {
            tipo: 'lista',
            nombre: 'Qué clase de cosa',
            en: 'clase',
            valor: filtros.clase,
            todos: 'Todas',
            opciones: Object.entries(CLASES).map(([valor, texto]) => ({ valor, texto })),
          },
        ]}
      />
      {total === 0 ? (
        <Vacio
          titulo="No hay nada con esos filtros"
          detalle="Probá con otros, o sacalos para ver todo."
          accion={<BotonEnlace href={DIRECCION}>Sacar los filtros</BotonEnlace>}
        />
      ) : (
        <>
          <Tabla nombre="Registro de actividad" columnas={['Cuándo', 'Qué pasó', 'Dónde']}>
            {filas.map((fila) => {
              const entrada = mostrarEntrada(fila);
              return (
                <FilaQueAbre key={fila.id}>
                  <td>
                    <Momento de={fila.cuando} />
                  </td>
                  <td>
                    <Detalle entrada={entrada} />
                  </td>
                  <td>{entrada.donde}</td>
                </FilaQueAbre>
              );
            })}
          </Tabla>
          {/* Con más de una página, ya lo dice el paginador. */}
          {total <= POR_PAGINA && <small>{total === 1 ? '1 línea' : `${total} líneas`}</small>}
          <Paginador
            nombre="Páginas del registro"
            pagina={pagina}
            total={total}
            direccionDe={(una) => direccionDe(filtros, una)}
          />
        </>
      )}
    </>
  );
}
