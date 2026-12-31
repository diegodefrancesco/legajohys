'use client';

import { type SubmitEvent, useRef, useState } from 'react';
import { avisar } from '@/componentes/piezas/avisos';
import { Boton } from '@/componentes/piezas/boton';
import { Campo } from '@/componentes/piezas/campo';
import estilos from '../muestra.module.css';

/** No guarda ni manda nada: muestra qué pasa al guardar. */
export function FormularioDeEjemplo() {
  const [empresa, setEmpresa] = useState('');
  const [error, setError] = useState<string>();
  const campo = useRef<HTMLInputElement>(null);

  function guardar(evento: SubmitEvent) {
    evento.preventDefault();
    if (!empresa.trim()) {
      setError('Falta el nombre de la empresa.');
      campo.current?.focus();
      return;
    }
    avisar('Se guardó');
  }

  return (
    <form className={estilos.tarjeta} onSubmit={guardar} noValidate>
      <Campo
        ref={campo}
        nombre="Nombre de la empresa"
        obligatorio
        value={empresa}
        error={error}
        autoComplete="off"
        onChange={(evento) => {
          setEmpresa(evento.target.value);
          if (evento.target.value.trim()) setError(undefined);
        }}
      />
      <Campo nombre="Observaciones" name="observaciones" autoComplete="off" />
      <div className={estilos.fila}>
        <Boton type="submit" tipo="principal">
          Guardar
        </Boton>
      </div>
    </form>
  );
}
