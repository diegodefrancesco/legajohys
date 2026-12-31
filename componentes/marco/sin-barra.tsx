import type { ReactNode } from 'react';
import { VERSION } from '@/lib/version';
import { Encabezado } from './encabezado';
import estilos from './marco.module.css';
import { PieConVersion } from './pie';
import { Techo } from './techo';
import type { Consultora, IconosDelEncabezado } from './tipos';

type Props = { consultora: Consultora; iconos?: IconosDelEncabezado; children: ReactNode };

/** El marco de las pantallas con usuario que no son de un lugar. */
export function MarcoSinBarra({ consultora, iconos, children }: Props) {
  return (
    <div className={estilos.marco}>
      <Techo>
        <Encabezado consultora={consultora} iconos={iconos} />
      </Techo>
      <main className={estilos.contenido}>{children}</main>
      <PieConVersion version={VERSION} />
    </div>
  );
}
