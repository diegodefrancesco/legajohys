'use client';

import { type ReactNode, useEffect, useRef, useState } from 'react';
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
