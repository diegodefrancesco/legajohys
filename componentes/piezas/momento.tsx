import { mostrarMomento } from '@/lib/fechas';

/** El día y la hora de algo que pasó, en la hora de la instalación. */
export function Momento({ de }: { de: Date }) {
  return <time dateTime={de.toISOString()}>{mostrarMomento(de)}</time>;
}
