import { type ColorDeEstado, Estado } from '@/componentes/piezas/estado';
import { Tabla } from '@/componentes/piezas/tabla';

const ESTADOS: [ColorDeEstado, string][] = [
  ['vencido', 'Vencido'],
  ['por-vencer', 'Por vencer'],
  ['vigente', 'Vigente'],
  ['por-aprobar', 'Por aprobar'],
];

/** Una lista ficticia, más larga que la pantalla. */
export function ContenidoLargo() {
  return (
    <Tabla nombre="Documentos de ejemplo" columnas={['Documento', 'Vence', 'Estado']}>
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
    </Tabla>
  );
}
