'use client';

import { createContext, type ReactNode, useContext, useRef, useState } from 'react';
import { type EstadoDeLaBarra, recordarBarra } from '@/lib/aspecto/barra-recordada';
import { useLugarEscondido } from './lugar-escondido';
import estilos from './marco.module.css';

type Barra = {
  estado: EstadoDeLaBarra;
  alternar: () => void;
  /** En el celular y en la tableta, la barra se abre en un panel. No se recuerda abierto. */
  panelAbierto: boolean;
  abrirPanel: (abrir: boolean) => void;
};

const Contexto = createContext<Barra | null>(null);

// Lo último que se eligió en esta página. Al volver a una pantalla ya vista, el navegador puede
// mostrarla como la mandó antes el servidor, con la barra de otra manera.
let ultimo: EstadoDeLaBarra | undefined;

export function MarcoConEstado({
  alEntrar,
  children,
}: {
  alEntrar: EstadoDeLaBarra;
  children: ReactNode;
}) {
  const [estado, setEstado] = useState(ultimo ?? alEntrar);
  const [panelAbierto, abrirPanel] = useState(false);
  const marco = useRef<HTMLDivElement>(null);
  const escondido = useLugarEscondido(marco, panelAbierto);

  function alternar() {
    ultimo = estado === 'contraida' ? 'expandida' : 'contraida';
    setEstado(ultimo);
    recordarBarra(ultimo);
  }

  return (
    <Contexto value={{ estado, alternar, panelAbierto, abrirPanel }}>
      <div
        ref={marco}
        className={`${estilos.marco} ${estilos['con-encabezado']}`}
        data-barra={estado}
        data-lugar-escondido={escondido || undefined}
      >
        {children}
      </div>
    </Contexto>
  );
}

export function useBarra(): Barra {
  const barra = useContext(Contexto);
  if (!barra) throw new Error('La barra va siempre adentro de su marco.');
  return barra;
}
