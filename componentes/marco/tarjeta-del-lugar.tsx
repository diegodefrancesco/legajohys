'use client';

import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { Fila, Pila } from '@/componentes/piezas/acomodar';
import { Boton, BotonEnlace } from '@/componentes/piezas/boton';
import { Datos } from '@/componentes/piezas/datos';
import { Ventana } from '@/componentes/piezas/ventana';
import estilos from './encabezado.module.css';
import type { Destino, Lugar } from './tipos';

/** En qué lugar se está. Al tocarla se ven sus datos y lo que se puede hacer con él. */
export function TarjetaDelLugar({ lugar }: { lugar: Lugar }) {
  const [abierta, setAbierta] = useState(false);
  const { empresa, nombre, datosDeLaEmpresa, datosDelLugar, editar, verEmpresa, cambiar } = lugar;
  const title = `${empresa}, ${nombre}`;
  const contenido = (
    <>
      <span className={estilos.empresa}>{empresa}</span>
      <span className={estilos.obra}>{nombre}</span>
    </>
  );
  // Sin nada conectado, no hay ventana que abrir.
  if (!datosDeLaEmpresa && !datosDelLugar && !editar && !verEmpresa && !cambiar) {
    return (
      <div className={estilos.lugar} title={title} data-lugar>
        {contenido}
      </div>
    );
  }

  const cerrar = () => setAbierta(false);
  return (
    <Ventana
      boton={
        <button className={estilos.lugar} title={title} data-lugar>
          {contenido}
          <span className="solo-para-escuchar">, ver los datos</span>
          <ChevronDown className={estilos.flecha} />
        </button>
      }
      titulo={empresa}
      abierta={abierta}
      alCambiar={setAbierta}
    >
      <Pila>
        {datosDeLaEmpresa && <Datos datos={datosDeLaEmpresa} />}
        <h3>{nombre}</h3>
        {datosDelLugar && <Datos datos={datosDelLugar} />}
        <Fila>
          <Accion nombre="Editar" destino={editar} alTocar={cerrar} />
          <Accion nombre="Ver empresa" destino={verEmpresa} alTocar={cerrar} />
          <Accion nombre="Cambiar de lugar" destino={cambiar} alTocar={cerrar} />
        </Fila>
      </Pila>
    </Ventana>
  );
}

type PropsDeAccion = { nombre: string; destino?: Destino; alTocar: () => void };

function Accion({ nombre, destino, alTocar }: PropsDeAccion) {
  if (!destino) return null;
  const onClick = () => {
    alTocar();
    destino.alTocar?.();
  };
  if (!destino.href) return <Boton onClick={onClick}>{nombre}</Boton>;
  return (
    <BotonEnlace href={destino.href} onClick={onClick}>
      {nombre}
    </BotonEnlace>
  );
}
