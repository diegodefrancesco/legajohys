'use client';

import { useSyncExternalStore } from 'react';
import { Enlace } from '@/componentes/piezas/enlace';
import { MODO_INICIAL, MODOS, PALETA_INICIAL, PALETAS } from '@/lib/aspecto/paletas';
import estilos from './muestra.module.css';

const NOMBRES = {
  verde: 'Verde',
  azul: 'Azul',
  bordo: 'Bordó',
  violeta: 'Violeta',
  grafito: 'Grafito',
  claro: 'Claro',
  oscuro: 'Oscuro',
};

function mirarLaRaiz(alCambiar: () => void): () => void {
  const observador = new MutationObserver(alCambiar);
  observador.observe(document.documentElement, { attributeFilter: ['data-paleta', 'data-modo'] });
  return () => observador.disconnect();
}

/**
 * Los botones para cambiar de paleta y de modo. Van en la raíz de la página, para que valgan
 * también en las ventanas. No se guardan: al volver a entrar está la verde, en claro.
 */
export function Controles() {
  return (
    <div className={estilos.controles}>
      <Grupo titulo="Paleta" dato="paleta" opciones={PALETAS} inicial={PALETA_INICIAL} />
      <Grupo titulo="Modo" dato="modo" opciones={MODOS} inicial={MODO_INICIAL} />
    </div>
  );
}

/** Lo mismo, con la vuelta al índice. */
export function ControlesDeUnaParte() {
  return (
    <>
      <p>
        <Enlace href="/muestra">Volver al índice de la muestra</Enlace>
      </p>
      <Controles />
    </>
  );
}

function Grupo({
  titulo,
  dato,
  opciones,
  inicial,
}: {
  titulo: string;
  dato: 'paleta' | 'modo';
  opciones: readonly (keyof typeof NOMBRES)[];
  inicial: string;
}) {
  const elegida = useSyncExternalStore(
    mirarLaRaiz,
    () => document.documentElement.dataset[dato],
    () => inicial,
  );
  return (
    <fieldset className={estilos.grupo}>
      <legend>{titulo}</legend>
      {opciones.map((opcion) => (
        <label key={opcion} className={estilos.opcion}>
          <input
            type="radio"
            name={dato}
            value={opcion}
            checked={opcion === elegida}
            onChange={() => {
              document.documentElement.dataset[dato] = opcion;
            }}
          />
          {NOMBRES[opcion]}
        </label>
      ))}
    </fieldset>
  );
}
