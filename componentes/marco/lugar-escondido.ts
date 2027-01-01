'use client';

import { type RefObject, useEffect, useRef, useState } from 'react';
import { useEsCelular } from './es-celular';

/** Lo que hay que moverse para que cuente: un dedo apoyado siempre tiembla un poco. */
const MINIMO = 8;

/**
 * En el celular, la línea del lugar se esconde al bajar y vuelve al subir. En los otros
 * tamaños la página no se mueve, y por eso no pasa nada. Deja además anotado, para los estilos, cuánto mide
 * esa línea y dónde termina lo que se ve del encabezado.
 */
export function useLugarEscondido(marco: RefObject<HTMLElement | null>, quieto: boolean): boolean {
  const celular = useEsCelular();
  const [escondido, setEscondido] = useState(false);
  // Al girar el aparato puede pasar a otro tamaño, también con la barra abierta.
  if (escondido && !celular) setEscondido(false);
  const antes = useRef(0);

  useEffect(() => {
    const lugar = marco.current?.querySelector<HTMLElement>('[data-lugar]');
    if (!lugar || quieto) return;
    antes.current = window.scrollY;

    function alMoverse() {
      // Al llegar a una punta, el iPhone se pasa y vuelve: eso no es subir ni bajar.
      const tope = document.documentElement.scrollHeight - window.innerHeight;
      const ahora = Math.min(Math.max(window.scrollY, 0), Math.max(tope, 0));
      // Arriba de todo se ve siempre: si no, quedaría su hueco.
      if (ahora <= lugar!.offsetHeight) setEscondido(false);
      else if (Math.abs(ahora - antes.current) < MINIMO) return;
      // Con el teclado puesto ahí, no se va.
      else setEscondido(ahora > antes.current && !lugar!.matches(':focus-visible'));
      antes.current = ahora;
    }
    const mostrar = () => setEscondido(false);

    window.addEventListener('scroll', alMoverse, { passive: true });
    lugar.addEventListener('focus', mostrar);
    return () => {
      window.removeEventListener('scroll', alMoverse);
      lugar.removeEventListener('focus', mostrar);
    };
  }, [marco, quieto]);

  useEffect(() => {
    const encabezado = marco.current?.querySelector('header');
    const lugar = encabezado?.querySelector<HTMLElement>('[data-lugar]');
    if (!encabezado || !lugar) return;
    // En «body», porque la barra se dibuja afuera del marco.
    const { style } = document.body;
    const medir = () => {
      const alto = lugar.offsetHeight;
      const fin = encabezado.offsetHeight - (escondido ? alto : 0);
      style.setProperty('--alto-del-lugar', `${alto}px`);
      style.setProperty('--fin-del-encabezado', `${fin}px`);
    };
    const mirar = new ResizeObserver(medir);
    mirar.observe(encabezado);
    mirar.observe(lugar);
    medir();
    return () => {
      mirar.disconnect();
      style.removeProperty('--alto-del-lugar');
      style.removeProperty('--fin-del-encabezado');
    };
  }, [marco, escondido]);

  return escondido;
}
