import { Inbox } from 'lucide-react';
import type { ReactNode } from 'react';
import estilos from './estados.module.css';

/** Todavía no hay nada. Dice qué falta y qué se puede hacer. */
export function Vacio({
  titulo,
  detalle,
  accion,
}: {
  titulo: string;
  detalle: string;
  accion?: ReactNode;
}) {
  return (
    <section className={estilos.estado}>
      <Inbox size={32} />
      <h2>{titulo}</h2>
      <p className={estilos.detalle}>{detalle}</p>
      {accion && <div className={estilos.accion}>{accion}</div>}
    </section>
  );
}
