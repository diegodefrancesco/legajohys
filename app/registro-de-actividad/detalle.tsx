'use client';

import { Datos } from '@/componentes/piezas/datos';
import { BotonDeFila } from '@/componentes/piezas/tabla';
import { Ventana } from '@/componentes/piezas/ventana';
import type { Entrada } from '@/lib/actividad/mostrar';

/**
 * Lo que dice una línea, y su ventana con todo lo que se guardó. Ya vino con la página: se abre
 * también sin conexión.
 */
export function Detalle({ entrada: { frase, datos, cambios } }: { entrada: Entrada }) {
  return (
    <Ventana boton={<BotonDeFila>{frase}</BotonDeFila>} titulo={frase}>
      {cambios.length > 0 && (
        <>
          <h3>Qué cambió</h3>
          <Datos datos={cambios} />
          <h3>Lo demás</h3>
        </>
      )}
      <Datos datos={datos} />
    </Ventana>
  );
}
