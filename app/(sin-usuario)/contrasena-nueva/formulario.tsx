'use client';

import { CampoDeContrasena } from '@/componentes/piezas/campo-de-contrasena';
import { Formulario } from '@/componentes/piezas/formulario';
import { cambiar } from './acciones';

export function FormularioDeContrasena({ clave }: { clave: string }) {
  return (
    <Formulario enviar={cambiar} boton="Guardar la contraseña">
      {(errores) => (
        <>
          <input type="hidden" name="clave" value={clave} />
          <CampoDeContrasena
            para="elegir"
            nombre="Contraseña nueva"
            name="contrasena"
            error={errores.contrasena}
          />
        </>
      )}
    </Formulario>
  );
}
