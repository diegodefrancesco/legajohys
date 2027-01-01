import { Filtros } from '@/componentes/piezas/filtros';
import type { Opciones } from '../ejemplos';

function textoDe(opcion: string | string[] | undefined): string | undefined {
  return typeof opcion === 'string' ? opcion : undefined;
}

/** Quedan en la dirección de la página, pero no filtran nada: son para ver cómo se acomodan. */
export function FiltrosDeEjemplo({
  opciones,
  direccion,
}: {
  opciones: Opciones;
  direccion: string;
}) {
  return (
    <Filtros
      nombre="Filtros de ejemplo"
      direccion={direccion}
      campos={[
        { tipo: 'fecha', nombre: 'Desde', en: 'desde', valor: textoDe(opciones.desde) },
        { tipo: 'fecha', nombre: 'Hasta', en: 'hasta', valor: textoDe(opciones.hasta) },
        {
          tipo: 'lista',
          nombre: 'Tipo',
          en: 'tipo',
          valor: textoDe(opciones.tipo),
          todos: 'Todos',
          opciones: [
            { valor: 'ruido', texto: 'Medición de ruido' },
            { valor: 'planilla', texto: 'Planilla de asistencia' },
          ],
        },
        {
          tipo: 'lista',
          nombre: 'Lugar',
          en: 'lugar',
          valor: textoDe(opciones.lugar),
          todos: 'Todos',
          opciones: [
            { valor: 'norte', texto: 'Planta Norte' },
            { valor: 'sur', texto: 'Depósito Sur' },
          ],
        },
      ]}
    />
  );
}
