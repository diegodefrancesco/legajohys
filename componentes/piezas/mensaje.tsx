import { CircleAlert, CircleCheck, TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import estilos from './mensaje.module.css';

export type TipoDeMensaje = 'error' | 'advertencia' | 'bien';

const TIPOS = {
  error: { Icono: TriangleAlert, palabra: 'Error' },
  advertencia: { Icono: CircleAlert, palabra: 'Atención' },
  bien: { Icono: CircleCheck, palabra: 'Listo' },
};

/** Un mensaje que queda en la pantalla. Para lo que ya se hizo y se va solo está `avisar`. */
export function Mensaje({ tipo, children }: { tipo: TipoDeMensaje; children: ReactNode }) {
  const { Icono, palabra } = TIPOS[tipo];
  return (
    <div
      className={`${estilos.mensaje} ${estilos[tipo]}`}
      role={tipo === 'error' ? 'alert' : undefined}
    >
      <Icono size={18} />
      <div>
        <strong>{palabra}:</strong> {children}
      </div>
    </div>
  );
}
