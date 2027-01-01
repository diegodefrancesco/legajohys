import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { cuantasPaginas, paginasALaVista, POR_PAGINA } from '@/lib/paginas';
import { BotonEnlace } from './boton';
import { Enlace } from './enlace';
import estilos from './paginador.module.css';

type Props = {
  /** De qué lista. Lo dice el lector de pantalla. */
  nombre: string;
  pagina: number;
  /** Cuántos hay en toda la lista. */
  total: number;
  direccionDe: (pagina: number) => string;
};

/** Va debajo de una lista larga. Si entra en una sola página, no aparece. */
export function Paginador({ nombre, pagina, total, direccionDe }: Props) {
  const ultima = cuantasPaginas(total);
  if (ultima === 1) return null;
  // Cambia solo la lista: la pantalla queda a la altura en la que estaba.
  const a = (una: number) => ({ href: direccionDe(una), scroll: false });
  const desde = (pagina - 1) * POR_PAGINA + 1;
  return (
    <nav className={estilos.paginador} aria-label={nombre}>
      <small>
        {desde} a {Math.min(desde + POR_PAGINA - 1, total)} de {total}
      </small>
      <small className={estilos.corto}>
        Página {pagina} de {ultima}
      </small>
      <div className={estilos.paginas}>
        {pagina > 2 && (
          <BotonEnlace {...a(1)} aria-label="Primera página" title="Primera página">
            <ChevronsLeft />
          </BotonEnlace>
        )}
        {pagina > 1 && (
          <BotonEnlace {...a(pagina - 1)}>
            <ChevronLeft />
            Anterior
          </BotonEnlace>
        )}
        <ul className={estilos.numeros}>
          {paginasALaVista(pagina, ultima).map((una, i) => (
            <li key={una ?? `salto-${i}`}>
              {una === null ? (
                '…'
              ) : (
                <Enlace
                  {...a(una)}
                  className={estilos.numero}
                  aria-label={`Página ${una}`}
                  aria-current={una === pagina ? 'page' : undefined}
                >
                  {una}
                </Enlace>
              )}
            </li>
          ))}
        </ul>
        {pagina < ultima && (
          <BotonEnlace {...a(pagina + 1)}>
            Siguiente
            <ChevronRight />
          </BotonEnlace>
        )}
        {pagina < ultima - 1 && (
          <BotonEnlace {...a(ultima)} aria-label="Última página" title="Última página">
            <ChevronsRight />
          </BotonEnlace>
        )}
      </div>
    </nav>
  );
}
