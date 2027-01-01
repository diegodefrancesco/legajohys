'use server';

import { redirect } from 'next/navigation';
import type { Respuesta } from '@/lib/formulario';
import { crearLaInstalacion, type DatosDelPrimero } from '@/lib/ingreso/primer-acceso';
import {
  contextoDelEnvio,
  noEntro,
  recordarSesion,
  responder,
  texto,
} from '@/lib/ingreso/responder';

export async function crear(datos: FormData): Promise<Respuesta<keyof DatosDelPrimero>> {
  return responder(async () => {
    const respuesta = await crearLaInstalacion(
      {
        clave: texto(datos, 'clave'),
        nombre: texto(datos, 'nombre'),
        apellido: texto(datos, 'apellido'),
        correo: texto(datos, 'correo'),
        contrasena: texto(datos, 'contrasena'),
        consultora: texto(datos, 'consultora'),
      },
      await contextoDelEnvio(datos),
    );
    switch (respuesta.estado) {
      case 'revisar':
        return respuesta;
      case 'mal':
        return { estado: 'revisar', errores: { clave: 'La clave no es correcta.' } };
      case 'cerrado':
        return redirect('/ingresar');
      case 'bien':
        await recordarSesion(respuesta.resultado);
        return redirect('/');
      default:
        return noEntro(respuesta, '');
    }
  });
}
