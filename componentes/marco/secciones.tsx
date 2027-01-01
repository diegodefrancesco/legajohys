'use client';

import {
  ArrowLeft,
  CalendarDays,
  ClipboardCheck,
  FileText,
  Footprints,
  GraduationCap,
  ListTodo,
  type LucideIcon,
} from 'lucide-react';
import type { ReactNode } from 'react';
import estilos from './barra.module.css';
import { Contador } from './contador';
import type { DestinoConContador, Seccion, SeccionesDeLaBarra } from './tipos';
import { Tocable } from './tocable';

/** Las seis, siempre en este orden. */
const SECCIONES: { cual: Seccion; nombre: string; Icono: LucideIcon }[] = [
  { cual: 'documentos', nombre: 'Documentos', Icono: FileText },
  { cual: 'agenda', nombre: 'Agenda', Icono: CalendarDays },
  { cual: 'visitas', nombre: 'Visitas', Icono: Footprints },
  { cual: 'plan-de-accion', nombre: 'Plan de acción', Icono: ListTodo },
  { cual: 'capacitacion', nombre: 'Capacitación', Icono: GraduationCap },
  { cual: 'checklists', nombre: 'Checklists', Icono: ClipboardCheck },
];

type Props = SeccionesDeLaBarra & {
  /** Con la barra contraída, el nombre aparece al pasar el mouse. */
  soloIconos?: boolean;
  /** La que cierra el panel, en el celular y en la tableta. */
  cruz?: ReactNode;
  alElegir?: () => void;
};

export function Secciones(props: Props) {
  const { volver, secciones = {}, elegida, soloIconos, cruz, alElegir } = props;
  function dibujar(
    nombre: string,
    Icono: LucideIcon,
    destino: DestinoConContador,
    { cual, aDonde }: { cual?: Seccion; aDonde?: string } = {},
  ) {
    return (
      <Tocable
        destino={destino}
        className={estilos.seccion}
        title={aDonde ?? (soloIconos ? nombre : undefined)}
        elegida={cual !== undefined && cual === elegida}
        alElegir={alElegir}
      >
        <Icono />
        <span className={soloIconos ? 'solo-para-escuchar' : estilos.nombre}>{nombre}</span>
        <Contador cuantos={destino.contador} encima={soloIconos} />
      </Tocable>
    );
  }

  return (
    <nav aria-label="Secciones del lugar">
      <ul className={estilos.lista}>
        {(cruz || volver) && (
          <li className={`${estilos.vuelta} ${cruz ? estilos['con-cruz'] : ''}`}>
            {volver && dibujar('Volver', ArrowLeft, volver, { aDonde: 'Volver a las empresas' })}
            {cruz}
          </li>
        )}
        {SECCIONES.map(({ cual, nombre, Icono }) => {
          const destino = secciones[cual];
          return destino && <li key={cual}>{dibujar(nombre, Icono, destino, { cual })}</li>;
        })}
      </ul>
    </nav>
  );
}
