import logo from '@/logos/logo-completo-claro.svg';
import estilos from './logo.module.css';

/** El logo de LegajoHYS, para el ingreso. Es el de fondo claro: esa pantalla va siempre en claro. */
export function Logo() {
  return (
    // El componente de Next.js agrega estilos sueltos, que el límite de programas frena.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={logo.src}
      width={logo.width}
      height={logo.height}
      alt="LegajoHYS"
      className={estilos.logo}
    />
  );
}
