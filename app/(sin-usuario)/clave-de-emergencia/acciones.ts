'use server';

import { redirect } from 'next/navigation';
import type { Respuesta } from '@/lib/formulario';
import { type DatosDeEmergencia, entrarConEmergencia } from '@/lib/ingreso/emergencia';
import {
  contextoDelEnvio,
  noEntro,
  recordarSesion,
  responder,
  texto,
} from '@/lib/ingreso/responder';

export async function usar(datos: FormData): Promise<Respuesta<keyof DatosDeEmergencia>> {
  return responder(async () => {
    const respuesta = await entrarConEmergencia(
      {
        correo: texto(datos, 'correo'),
        clave: texto(datos, 'clave'),
        contrasena: texto(datos, 'contrasena'),
      },
      await contextoDelEnvio(datos),
    );
    switch (respuesta.estado) {
      case 'revisar':
        return respuesta;
      case 'no-existe':
        return redirect('/ingresar');
      case 'bien':
        await recordarSesion(respuesta.resultado);
        return redirect('/');
      default:
        // Igual para todos los motivos: no dice si el correo es de alguien, ni si es propietario.
        return noEntro(respuesta, 'El correo o la clave no son correctos, o esa clave ya se usó.');
    }
  });
}
