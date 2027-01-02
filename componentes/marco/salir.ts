'use client';

import { unstable_rethrow } from 'next/navigation';
import { useOffline } from 'next/offline';
import { useTransition } from 'react';
import { avisar } from '@/componentes/piezas/avisos';

/** Cierra la sesión y va al ingreso. Sin conexión no hace nada: no se podría cerrar. */
export function useSalir(cerrar?: () => Promise<void>): () => void {
  const sinConexion = useOffline();
  const [saliendo, empezar] = useTransition();
  return () => {
    if (!cerrar || sinConexion || saliendo) return;
    empezar(async () => {
      try {
        await cerrar();
      } catch (error) {
        // Si la sesión ya no estaba, esto lleva al ingreso.
        unstable_rethrow(error);
        avisar('No se pudo cerrar la sesión. Probá de nuevo.');
        return;
      }
      // Cargando todo de nuevo: así, volver atrás no muestra nada de lo que se había visto.
      window.location.replace('/ingresar');
    });
  };
}
