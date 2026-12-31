import { Enlace } from '@/componentes/piezas/enlace';
import { LISTA_DE_VARIANTES } from '../ejemplos';
import estilos from '../muestra.module.css';

/** Para ver un marco con otros logos y otros nombres. */
export function Variantes({ parte }: { parte: string }) {
  return (
    <p className={estilos.fila}>
      Verlo con:
      {LISTA_DE_VARIANTES.map(({ cual, nombre }) => (
        <Enlace key={cual} href={`/muestra/${parte}?con=${cual}`}>
          {nombre}
        </Enlace>
      ))}
    </p>
  );
}
