import estilos from './pie.module.css';
import type { Consultora } from './tipos';

/** El pie de las pantallas con usuario. */
export function PieConVersion({ version }: { version: string }) {
  return <footer className={estilos.pie}>LegajoHYS v{version}</footer>;
}

/** El pie de las pantallas sin usuario: los datos de la consultora que haya, y nunca la versión. */
export function PieDeLaConsultora({ consultora }: { consultora?: Consultora }) {
  const datos = [consultora?.nombre, ...(consultora?.contacto ?? []), 'Hecho con LegajoHYS'];
  return <footer className={estilos.pie}>{datos.filter(Boolean).join(' · ')}</footer>;
}
