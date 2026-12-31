'use client';

import { useState } from 'react';
import { ErrorAlCargar } from '@/componentes/estados/error';
import { avisar } from '@/componentes/piezas/avisos';
import { Boton } from '@/componentes/piezas/boton';
import { Confirmar } from '@/componentes/piezas/confirmar';

export function EjemploDeAviso() {
  return <Boton onClick={() => avisar('Se guardó')}>Mostrar un aviso</Boton>;
}

export function EjemploDeVariosAvisos() {
  return (
    <Boton
      onClick={() => {
        for (const texto of ['Se guardó', 'Se mandó', 'Se archivó', 'Se aprobó']) avisar(texto);
      }}
    >
      Mostrar varios avisos
    </Boton>
  );
}

export function EjemploDeBorrar() {
  const [borrado, setBorrado] = useState(false);
  if (borrado) return <Boton onClick={() => setBorrado(false)}>Reponer el ejemplo borrado</Boton>;
  return (
    <Confirmar
      boton={<Boton>Borrar un documento</Boton>}
      titulo="¿Borrar «Medición de ruido»?"
      accion="Borrar documento"
      alConfirmar={() => {
        setBorrado(true);
        avisar('Se borró');
      }}
    >
      <p>Es de Planta Norte, con fecha 14/08/2026.</p>
      <p>Es definitivo: solo se recupera desde una copia de seguridad anterior.</p>
    </Confirmar>
  );
}

/** Tarda un poco y no lo logra: la ventana espera y lo dice, sin cerrarse. */
export function EjemploDeBorrarQueFalla() {
  return (
    <Confirmar
      boton={<Boton>Borrar uno que falla</Boton>}
      titulo="¿Borrar «Medición de iluminación»?"
      accion="Borrar documento"
      alConfirmar={() => new Promise((_, fallar) => setTimeout(fallar, 1_000))}
    >
      <p>Es de Planta Norte, con fecha 10/12/2026.</p>
    </Confirmar>
  );
}

export function EjemploDeError() {
  return <ErrorAlCargar alReintentar={() => avisar('Se reintentó')} />;
}

export function EjemploDeTrabajando() {
  const [trabajando, setTrabajando] = useState(false);
  const [veces, setVeces] = useState(0);
  return (
    <>
      <Boton
        tipo="principal"
        trabajando={trabajando}
        onClick={() => {
          setVeces(veces + 1);
          setTrabajando(true);
          setTimeout(() => setTrabajando(false), 2_000);
        }}
      >
        Probar uno que tarda
      </Boton>
      <span>Tocado: {veces}</span>
    </>
  );
}

/** Falla de verdad, para ver la pantalla que sale. Al reintentar, anda. */
export function EjemploDeFalla() {
  const [falla, setFalla] = useState(false);
  if (falla) throw new Error('detalle-interno-de-ejemplo');
  return <Boton onClick={() => setFalla(true)}>Provocar una falla en la pantalla</Boton>;
}
