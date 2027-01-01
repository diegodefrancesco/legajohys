'use client';

import { Fila } from '@/componentes/piezas/acomodar';
import { CampoDeContrasena } from '@/componentes/piezas/campo-de-contrasena';
import { Formulario } from '@/componentes/piezas/formulario';
import { Casilla } from '@/componentes/piezas/opciones';
import { CampoDeCorreo } from '../campo-de-correo';
import { entrar } from './acciones';

export function FormularioDeIngreso({ volver }: { volver: string }) {
  return (
    <Formulario enviar={entrar} boton="Ingresar" deAUno>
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
          <Fila>
            <Casilla suelta name="queda" value="si">
              No cerrar sesión
            </Casilla>
          </Fila>
        </>
      )}
    </Formulario>
  );
}
