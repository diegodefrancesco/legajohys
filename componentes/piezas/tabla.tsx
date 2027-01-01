'use client';

import { ChevronRight } from 'lucide-react';
import {
  type ComponentProps,
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import estilos from './tabla.module.css';

type Props = {
  /** Qué lista. Lo dice el lector de pantalla. */
  nombre: string;
  columnas: readonly string[];
  /** Las filas: cada una, una `FilaDeTabla` o una `FilaQueAbre`. */
  children: ReactNode;
};

const Columnas = createContext<readonly string[]>([]);

/**
 * Si no entra a lo ancho, se desliza adentro de su recuadro, también con el teclado. Una sombra
 * avisa de qué lado sigue. En el celular no es una tabla: cada fila es una tarjeta, con el nombre
 * de cada columna al lado de su dato.
 */
export function Tabla({ nombre, columnas, children }: Props) {
  const recuadro = useRef<HTMLDivElement>(null);
  const [sigue, setSigue] = useState({ antes: false, despues: false });

  useEffect(() => {
    const uno = recuadro.current!;
    function mirar() {
      const falta = uno.scrollWidth - uno.clientWidth - uno.scrollLeft;
      // Con la pantalla ampliada, al llegar a la punta puede sobrar una parte de un píxel.
      const antes = uno.scrollLeft > 1;
      const despues = falta > 1;
      setSigue((era) =>
        era.antes === antes && era.despues === despues ? era : { antes, despues },
      );
    }
    const medidor = new ResizeObserver(mirar);
    medidor.observe(uno);
    medidor.observe(uno.firstElementChild!);
    uno.addEventListener('scroll', mirar, { passive: true });
    return () => {
      medidor.disconnect();
      uno.removeEventListener('scroll', mirar);
    };
  }, []);

  return (
    <div
      className={estilos.tabla}
      data-sigue-antes={sigue.antes || undefined}
      data-sigue-despues={sigue.despues || undefined}
    >
      <div ref={recuadro} className={estilos.marco} tabIndex={0} role="region" aria-label={nombre}>
        {/* Con su papel escrito: sin eso, al dibujarla como tarjetas algún lector lo pierde. */}
        <table role="table">
          <thead>
            <tr>
              {columnas.map((columna) => (
                <th key={columna} scope="col">
                  {columna}
                </th>
              ))}
            </tr>
          </thead>
          <tbody role="rowgroup">
            <Columnas value={columnas}>{children}</Columnas>
          </tbody>
        </table>
      </div>
    </div>
  );
}

type PropsDeFila = {
  /** Una por columna, en el mismo orden. */
  celdas: readonly ReactNode[];
};

export function FilaDeTabla({ celdas }: PropsDeFila) {
  return (
    <tr role="row">
      <Celdas celdas={celdas} />
    </tr>
  );
}

/**
 * Una fila que abre algo al tocarla: lo avisa una flecha a la derecha. En una celda va un
 * `BotonDeFila`, que es el que lo abre.
 */
export function FilaQueAbre({ celdas }: PropsDeFila) {
  return (
    <tr
      role="row"
      className={estilos['que-abre']}
      onClick={({ target, currentTarget }) => {
        const tocado = target as Element;
        // Lo que se toca en la ventana también llega acá, aunque se dibuje en otro lado.
        if (!currentTarget.contains(tocado) || tocado.closest('button, a')) return;
        currentTarget.querySelector('button')?.click();
      }}
    >
      <Celdas celdas={celdas} alFinal={<ChevronRight className={estilos.flecha} />} />
    </tr>
  );
}

function Celdas({ celdas, alFinal }: PropsDeFila & { alFinal?: ReactNode }) {
  const columnas = useContext(Columnas);
  return columnas.map((columna, i) => {
    const celda = celdas[i];
    const vacia = celda === undefined || celda === null || celda === '';
    return (
      <td key={columna} role="cell" data-vacia={vacia || undefined}>
        <span className={estilos.columna}>{columna}</span>
        <div className={estilos.dato}>{celda}</div>
        {i === columnas.length - 1 && alFinal}
      </td>
    );
  });
}

/** Lo que se lee en la fila. Se ve como texto, y es un botón para llegar con el teclado. */
export function BotonDeFila(props: Omit<ComponentProps<'button'>, 'className' | 'style'>) {
  return <button type="button" {...props} className={estilos['boton-de-fila']} />;
}
