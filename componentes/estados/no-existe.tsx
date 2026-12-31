import { SearchX } from 'lucide-react';
import { Enlace } from '@/componentes/piezas/enlace';
import estilos from './estados.module.css';

/**
 * Lo mismo para lo que no existe y para lo que no le toca a quien lo abre: con dos mensajes
 * distintos, se podría averiguar que algo existe.
 */
export function NoExiste({ pantallaEntera = false }: { pantallaEntera?: boolean }) {
  const Titulo = pantallaEntera ? 'h1' : 'h2';
  return (
    <section className={estilos.estado}>
      <SearchX size={32} />
      <Titulo>Esto no existe, o no tenés acceso</Titulo>
      <p className={estilos.accion}>
        <Enlace href="/">Volver al inicio</Enlace>
      </p>
    </section>
  );
}
