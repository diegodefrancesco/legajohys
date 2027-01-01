import type { ReactNode } from 'react';
import { LugarDeLosAvisos } from '@/componentes/piezas/avisos';
import { Franja } from './franja';
import estilos from './marco.module.css';

/** Lo que queda fijo arriba, en orden: el encabezado, si lo hay, la franja y los avisos. */
export function Techo({ children }: { children?: ReactNode }) {
  return (
    <div className={estilos.techo}>
      {children}
      <div className={estilos.debajo}>
        <Franja />
        <LugarDeLosAvisos />
      </div>
    </div>
  );
}
