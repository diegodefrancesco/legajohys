'use server';

import { redirect } from 'next/navigation';
import type { Respuesta } from '@/lib/formulario';
import { cambiarConEnlace } from '@/lib/ingreso/olvide';
import { contextoDelEnvio, responder, texto } from '@/lib/ingreso/responder';

export async function cambiar(datos: FormData): Promise<Respuesta<'contrasena'>> {
  return responder(async () => {
    const respuesta = await cambiarConEnlace(
      { clave: texto(datos, 'clave'), contrasena: texto(datos, 'contrasena') },
      await contextoDelEnvio(datos),
    );
    if (respuesta.estado === 'revisar') return respuesta;
    // Sin el enlace, esa pantalla dice que ya no sirve y ofrece pedir otro.
    redirect(respuesta.estado === 'bien' ? '/ingresar?contrasena=cambiada' : '/contrasena-nueva');
  });
}
