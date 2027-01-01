import { cookies } from 'next/headers';
import type { ReactNode } from 'react';
import { COOKIE_DE_LA_BARRA, leerBarra } from '@/lib/aspecto/barra-recordada';
import { VERSION } from '@/lib/version';
import { Barra } from './barra';
import { Desplazable } from './desplazable';
import { Encabezado } from './encabezado';
import { MarcoConEstado } from './estado-de-la-barra';
import estilos from './marco.module.css';
import { Pie } from './pie';
import { Techo } from './techo';
import type { Consultora, IconosDelEncabezado, Lugar, SeccionesDeLaBarra } from './tipos';

type Props = {
  consultora: Consultora;
  lugar: Lugar;
  iconos?: IconosDelEncabezado;
  barra: SeccionesDeLaBarra;
  children: ReactNode;
};

/** El marco de lo que está adentro de un establecimiento o una obra. */
export async function MarcoConBarra({ consultora, lugar, iconos, barra, children }: Props) {
  // La mira el servidor, para que la barra llegue como se la dejó y no se la vea moverse.
  const alEntrar = leerBarra((await cookies()).get(COOKIE_DE_LA_BARRA)?.value);
  return (
    <MarcoConEstado alEntrar={alEntrar}>
      <Techo>
        <Encabezado consultora={consultora} lugar={lugar} iconos={iconos} conBarra />
      </Techo>
      <div className={estilos.cuerpo}>
        <Barra {...barra} />
        <Desplazable>
          <main className={estilos.contenido}>{children}</main>
          <Pie consultora={consultora} version={VERSION} />
        </Desplazable>
      </div>
    </MarcoConEstado>
  );
}
