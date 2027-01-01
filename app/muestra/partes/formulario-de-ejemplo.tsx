'use client';

import { type SubmitEvent, useRef, useState } from 'react';
import { Campos, Fila, Tarjeta } from '@/componentes/piezas/acomodar';
import { avisar } from '@/componentes/piezas/avisos';
import { Boton } from '@/componentes/piezas/boton';
import { Campo } from '@/componentes/piezas/campo';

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
    <form onSubmit={guardar} noValidate>
      <Tarjeta>
        <Campos>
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
        </Campos>
        <Fila>
          <Boton type="submit" tipo="principal">
            Guardar
          </Boton>
        </Fila>
      </Tarjeta>
    </form>
  );
}
