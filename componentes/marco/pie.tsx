import { Enlace } from '@/componentes/piezas/enlace';
import { REPOSITORIO } from '@/lib/repositorio';
import simbolo from '@/logos/simbolo.svg';
import simboloOscuro from '@/logos/simbolo-oscuro.svg';
import estilos from './pie.module.css';
import type { Consultora } from './tipos';

type Props = {
  consultora?: Consultora;
  /** Va solo con usuario. Sin ella, tampoco va el enlace al código. */
  version?: string;
};

/** El pie de todas las pantallas: la consultora de un lado y LegajoHYS del otro. */
export function Pie({ consultora, version }: Props) {
  return (
    <footer className={estilos.pie}>
      {consultora && <span>{[consultora.nombre, ...(consultora.contacto ?? [])].join(' · ')}</span>}
      <span className={estilos.legajo}>
        {version ? (
          <>
            <Enlace
              href={REPOSITORIO}
              target="_blank"
              rel="noopener"
              className={estilos.logo}
              aria-label="LegajoHYS en GitHub, en otra pestaña"
              title="LegajoHYS en GitHub"
            >
              <Simbolo />
            </Enlace>
            LegajoHYS v{version}
          </>
        ) : (
          <>
            <span className={estilos.logo}>
              <Simbolo />
            </span>
            Hecho con LegajoHYS
          </>
        )}
      </span>
    </footer>
  );
}

function Simbolo() {
  return (
    <>
      {/* El componente de Next.js agrega estilos sueltos, que el límite de programas frena. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={simbolo.src} alt="" className={estilos.claro} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={simboloOscuro.src} alt="" className={estilos.oscuro} />
    </>
  );
}
