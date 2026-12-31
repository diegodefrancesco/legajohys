import { type ColorDeEstado, Estado } from '@/componentes/piezas/estado';
import estilos from '../muestra.module.css';

const ESTADOS: [ColorDeEstado, string][] = [
  ['vencido', 'Vencido'],
  ['por-vencer', 'Por vencer'],
  ['vigente', 'Vigente'],
  ['por-aprobar', 'Por aprobar'],
];

/** Una lista ficticia, más larga que la pantalla. */
export function ContenidoLargo() {
  return (
    <div className={estilos.tabla} tabIndex={0} role="region" aria-label="Documentos de ejemplo">
      <table>
        <thead>
          <tr>
            <th scope="col">Documento</th>
            <th scope="col">Vence</th>
            <th scope="col">Estado</th>
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: 24 }, (_, i) => {
            const [color, palabra] = ESTADOS[i % ESTADOS.length]!;
            return (
              <tr key={i}>
                <td>Medición de ejemplo {i + 1}</td>
                <td>{String((i % 28) + 1).padStart(2, '0')}/08/2027</td>
                <td>
                  <Estado color={color}>{palabra}</Estado>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
