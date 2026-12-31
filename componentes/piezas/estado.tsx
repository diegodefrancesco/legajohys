import { CircleCheck, Clock, Eye, TriangleAlert } from 'lucide-react';
import estilos from './estado.module.css';

/** Los únicos cuatro colores de estado. Los demás estados usan uno de estos, con su palabra. */
export type ColorDeEstado = 'vigente' | 'por-vencer' | 'vencido' | 'por-aprobar';

const ICONOS = {
  vigente: CircleCheck,
  'por-vencer': Clock,
  vencido: TriangleAlert,
  'por-aprobar': Eye,
};

export function Estado({ color, children }: { color: ColorDeEstado; children: string }) {
  const Icono = ICONOS[color];
  return (
    <span className={`${estilos.estado} ${estilos[color]}`}>
      <Icono size={15} />
      {children}
    </span>
  );
}
