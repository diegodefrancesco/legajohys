'use client';

import { TriangleAlert } from 'lucide-react';
import { Boton } from '@/componentes/piezas/boton';
import { Enlace } from '@/componentes/piezas/enlace';
import estilos from './estados.module.css';

/** Algo falló. Nunca dice el motivo técnico: no le sirve a quien lo lee, y puede llevar datos. */
export function ErrorAlCargar({
  alReintentar,
  pantallaEntera = false,
}: {
  alReintentar: () => void;
  /**
   * Si es lo único que hay en la pantalla: su texto es el título, y lleva cómo salir. Sin la
   * barra del navegador no habría otra forma.
   */
  pantallaEntera?: boolean;
}) {
  const Titulo = pantallaEntera ? 'h1' : 'h2';
  return (
    <section className={estilos.estado} role="alert">
      <TriangleAlert />
      <Titulo>No se pudo cargar</Titulo>
      <p>Puede ser algo pasajero. Probá de nuevo en un momento.</p>
      <Boton tipo="principal" onClick={alReintentar}>
        Reintentar
      </Boton>
      {pantallaEntera && <Enlace href="/">Volver al inicio</Enlace>}
    </section>
  );
}
