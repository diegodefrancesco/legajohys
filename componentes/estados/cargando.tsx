import { LoaderCircle } from 'lucide-react';
import estilos from './estados.module.css';

export function Cargando({ texto = 'Cargando…' }: { texto?: string }) {
  return (
    <section className={estilos.estado} role="status">
      <LoaderCircle className="girando" />
      <p>{texto}</p>
    </section>
  );
}
