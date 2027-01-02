'use client';

import { Campo } from '@/componentes/piezas/campo';
import { CampoDeContrasena } from '@/componentes/piezas/campo-de-contrasena';
import { Formulario } from '@/componentes/piezas/formulario';
import { CampoDeCorreo } from '../campo-de-correo';
import { crear } from './acciones';

export function FormularioDelPrimerAcceso() {
  return (
    <Formulario enviar={crear} boton="Crear y entrar">
      {(errores) => (
        <>
          <CampoDeContrasena
            para="clave"
            nombre="Clave de la tarea diaria"
            name="clave"
            ayuda="La que creaste al instalar LegajoHYS. Está en tu hosting, en la variable CRON_SECRET. Demuestra que sos quien lo instaló."
            obligatorio
            error={errores.clave}
          />
          <Campo
            nombre="Nombre de tu consultora"
            name="consultora"
            ayuda="Se ve en todas las pantallas. Si trabajás por tu cuenta, puede ser tu nombre."
            autoComplete="organization"
            obligatorio
            error={errores.consultora}
          />
          <Campo
            nombre="Nombre"
            name="nombre"
            autoComplete="given-name"
            obligatorio
            error={errores.nombre}
          />
          <Campo
            nombre="Apellido"
            name="apellido"
            autoComplete="family-name"
            obligatorio
            error={errores.apellido}
          />
          <CampoDeCorreo obligatorio error={errores.correo} />
          <CampoDeContrasena
            para="elegir"
            nombre="Contraseña"
            name="contrasena"
            obligatorio
            error={errores.contrasena}
          />
        </>
      )}
    </Formulario>
  );
}
