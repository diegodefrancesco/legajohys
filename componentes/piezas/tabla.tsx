import type { ReactNode } from 'react';
import estilos from './tabla.module.css';

type Props = {
  /** Qué lista. Lo dice el lector de pantalla. */
  nombre: string;
  columnas: readonly string[];
  /** Las filas: cada una, un `<tr>` con sus `<td>`. */
  children: ReactNode;
};

/** Si no entra a lo ancho, se desliza adentro de su recuadro, también con el teclado. */
export function Tabla({ nombre, columnas, children }: Props) {
  return (
    <div className={estilos.marco} tabIndex={0} role="region" aria-label={nombre}>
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
  );
}
