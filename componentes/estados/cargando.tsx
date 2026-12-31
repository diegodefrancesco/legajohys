import { LoaderCircle } from 'lucide-react';
import estilos from './estados.module.css';

export function Cargando({ texto = 'Cargando…' }: { texto?: string }) {
  return (
    <section className={estilos.estado} role="status">
      <LoaderCircle className={estilos.girando} size={32} />
      <p>{texto}</p>
    </section>
  );
}
