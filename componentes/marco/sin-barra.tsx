import type { ReactNode } from 'react';
import { VERSION } from '@/lib/version';
import { Desplazable } from './desplazable';
import { Encabezado } from './encabezado';
import estilos from './marco.module.css';
import { Pie } from './pie';
import { Techo } from './techo';
import type { Consultora, IconosDelEncabezado } from './tipos';

type Props = { consultora: Consultora; iconos?: IconosDelEncabezado; children: ReactNode };

/** El marco de las pantallas con usuario que no son de un lugar. */
export function MarcoSinBarra({ consultora, iconos, children }: Props) {
  return (
    <div className={`${estilos.marco} ${estilos['con-encabezado']}`}>
      <Techo>
        <Encabezado consultora={consultora} iconos={iconos} />
      </Techo>
      <div className={estilos.cuerpo}>
        <Desplazable>
          <main className={estilos.contenido}>{children}</main>
          <Pie consultora={consultora} version={VERSION} />
        </Desplazable>
      </div>
    </div>
  );
}
