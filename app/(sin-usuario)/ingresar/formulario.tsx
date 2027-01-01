'use client';

import { CampoDeContrasena } from '@/componentes/piezas/campo-de-contrasena';
import { Formulario } from '@/componentes/piezas/formulario';
import { CampoDeCorreo } from '../campo-de-correo';
import { entrar } from './acciones';

export function FormularioDeIngreso({ volver }: { volver: string }) {
  return (
    <Formulario enviar={entrar} boton="Ingresar">
      {(errores) => (
        <>
          <input type="hidden" name="volver" value={volver} />
          <CampoDeCorreo error={errores.correo} />
          <CampoDeContrasena
            para="entrar"
            nombre="Contraseña"
            name="contrasena"
            error={errores.contrasena}
          />
        </>
      )}
    </Formulario>
  );
}
