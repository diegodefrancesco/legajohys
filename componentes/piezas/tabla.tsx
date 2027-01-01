'use client';

import { type ComponentProps, type ReactNode, useEffect, useRef, useState } from 'react';
import estilos from './tabla.module.css';

type Props = {
  /** Qué lista. Lo dice el lector de pantalla. */
  nombre: string;
  columnas: readonly string[];
  /** Las filas: cada una, un `<tr>` con sus `<td>`. */
  children: ReactNode;
};

/**
 * Si no entra a lo ancho, se desliza adentro de su recuadro, también con el teclado. Una sombra
 * avisa de qué lado sigue.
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
        <table>
          <thead>
            <tr>
              {columnas.map((columna) => (
                <th key={columna} scope="col">
                  {columna}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>{children}</tbody>
        </table>
      </div>
    </div>
  );
}

/** Una fila que abre algo al tocarla. Adentro lleva un `BotonDeFila`, que es el que lo abre. */
export function FilaQueAbre({ children }: { children: ReactNode }) {
  return (
    <tr
      className={estilos['que-abre']}
      onClick={({ target, currentTarget }) => {
        const tocado = target as Element;
        // Lo que se toca en la ventana también llega acá, aunque se dibuje en otro lado.
        if (!currentTarget.contains(tocado) || tocado.closest('button, a')) return;
        currentTarget.querySelector('button')?.click();
      }}
    >
      {children}
    </tr>
  );
}

/** Lo que se lee en la fila, y se puede tocar y recorrer con el teclado. */
export function BotonDeFila(props: Omit<ComponentProps<'button'>, 'className' | 'style'>) {
  return <button type="button" {...props} className={estilos['boton-de-fila']} />;
}
