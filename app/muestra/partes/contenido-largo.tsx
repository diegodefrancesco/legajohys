import { type ColorDeEstado, Estado } from '@/componentes/piezas/estado';
import { Paginador } from '@/componentes/piezas/paginador';
import { FilaDeTabla, Tabla } from '@/componentes/piezas/tabla';
import { paginaPedida, POR_PAGINA } from '@/lib/paginas';
import type { Opciones } from '../ejemplos';

const ESTADOS: [ColorDeEstado, string][] = [
  ['vencido', 'Vencido'],
  ['por-vencer', 'Por vencer'],
  ['vigente', 'Vigente'],
  ['por-aprobar', 'Por aprobar'],
];

const TOTAL = 143;

/** Una lista ficticia, más larga que la pantalla y con varias páginas. */
export function ContenidoLargo({
  opciones,
  direccion,
}: {
  opciones: Opciones;
  /** La de la pantalla, a la que se le suma la página. */
  direccion: string;
}) {
  const pagina = paginaPedida(opciones.pagina, TOTAL);
  const antes = (pagina - 1) * POR_PAGINA;
  return (
    <>
      <Tabla nombre="Documentos de ejemplo" columnas={['Documento', 'Vence', 'Estado']}>
        {Array.from({ length: Math.min(POR_PAGINA, TOTAL - antes) }, (_, fila) => {
          const i = antes + fila;
          const [color, palabra] = ESTADOS[i % ESTADOS.length]!;
          return (
            <FilaDeTabla
              key={i}
              celdas={[
                `Medición de ejemplo ${i + 1}`,
                `${String((i % 28) + 1).padStart(2, '0')}/08/2027`,
                <Estado key="estado" color={color}>
                  {palabra}
                </Estado>,
              ]}
            />
          );
        })}
      </Tabla>
      <Paginador
        nombre="Páginas de los documentos"
        pagina={pagina}
        total={TOTAL}
        direccionDe={(una) => `${direccion}&pagina=${una}`}
      />
    </>
  );
}
