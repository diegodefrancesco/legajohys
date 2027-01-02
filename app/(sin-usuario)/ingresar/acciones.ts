'use server';

import { redirect } from 'next/navigation';
import type { Respuesta } from '@/lib/formulario';
import { ingresar } from '@/lib/ingreso/ingresar';
import {
  contextoDelEnvio,
  noEntro,
  recordarSesion,
  responder,
  texto,
} from '@/lib/ingreso/responder';
import { direccionParaVolver } from '@/lib/ingreso/volver';

export async function entrar(datos: FormData): Promise<Respuesta<'correo' | 'contrasena'>> {
  return responder(async () => {
    const respuesta = await ingresar(
      {
        correo: texto(datos, 'correo'),
        contrasena: texto(datos, 'contrasena'),
        queda: texto(datos, 'queda') === 'si',
      },
      await contextoDelEnvio(datos),
    );
    if (respuesta.estado === 'revisar') return respuesta;
    if (respuesta.estado !== 'bien') {
      return noEntro(respuesta, 'El correo o la contraseña no son correctos.');
    }
    await recordarSesion(respuesta.resultado);
    redirect(direccionParaVolver(texto(datos, 'volver')));
  });
}
