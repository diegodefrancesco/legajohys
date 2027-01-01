import { Fila } from '@/componentes/piezas/acomodar';
import { Enlace } from '@/componentes/piezas/enlace';
import { LISTA_DE_VARIANTES } from '../ejemplos';

/** Para ver un marco con otros logos y otros nombres. */
export function Variantes({ parte }: { parte: string }) {
  return (
    <Fila>
      Verlo con:
      {LISTA_DE_VARIANTES.map(({ cual, nombre }) => (
        <Enlace key={cual} href={`/muestra/${parte}?con=${cual}`}>
          {nombre}
        </Enlace>
      ))}
    </Fila>
  );
}
