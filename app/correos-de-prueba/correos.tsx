'use client';

import { useState } from 'react';
import { Vacio } from '@/componentes/estados/vacio';
import { Tarjeta } from '@/componentes/piezas/acomodar';
import { CampoDeContrasena } from '@/componentes/piezas/campo-de-contrasena';
import { Datos } from '@/componentes/piezas/datos';
import { Enlace } from '@/componentes/piezas/enlace';
import { Formulario } from '@/componentes/piezas/formulario';
import { type CorreosVistos, ver } from './acciones';

export function VerLosCorreos() {
  const [correos, setCorreos] = useState<CorreosVistos['correos']>();
  return (
    <>
      <Formulario
        enviar={ver}
        boton={correos ? 'Actualizar' : 'Ver los correos'}
        alTerminar={(vistos: CorreosVistos) => setCorreos(vistos.correos)}
      >
        {(errores) => (
          <CampoDeContrasena
            para="clave"
            nombre="Clave de la tarea diaria"
            name="clave"
            error={errores.clave}
          />
        )}
      </Formulario>
      {correos?.length === 0 && (
        <Vacio
          titulo="Todavía no se mandó ningún correo"
          detalle="Acá va a aparecer, por ejemplo, el enlace para cambiar una contraseña."
        />
      )}
      {correos?.map(({ id, cuando, para, asunto, texto }) => (
        <Tarjeta key={id}>
          <h2>{asunto}</h2>
          <Datos
            datos={[
              { nombre: 'Para', valor: para },
              { nombre: 'Cuándo', valor: cuando },
            ]}
          />
          {texto.split('\n\n').map((parrafo, i) => (
            <p key={i}>
              {/^https?:\/\/\S+$/.test(parrafo) ? (
                <Enlace href={parrafo}>{parrafo}</Enlace>
              ) : (
                parrafo
              )}
            </p>
          ))}
        </Tarjeta>
      ))}
    </>
  );
}
