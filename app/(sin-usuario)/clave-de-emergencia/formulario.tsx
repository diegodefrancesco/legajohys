'use client';

import { CampoDeContrasena } from '@/componentes/piezas/campo-de-contrasena';
import { Formulario } from '@/componentes/piezas/formulario';
import { CampoDeCorreo } from '../campo-de-correo';
import { usar } from './acciones';

export function FormularioDeEmergencia() {
  return (
    <Formulario enviar={usar} boton="Cambiar la contraseña y entrar">
      {(errores) => (
        <>
          <CampoDeCorreo error={errores.correo} />
          <CampoDeContrasena
            para="clave"
            nombre="Clave de emergencia"
            name="clave"
            ayuda="La que pusiste en tu hosting, en la variable CLAVE_DE_EMERGENCIA."
            error={errores.clave}
          />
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
