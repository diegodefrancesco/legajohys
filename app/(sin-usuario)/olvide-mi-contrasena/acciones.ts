'use server';

import { redirect } from 'next/navigation';
import { after } from 'next/server';
import { emprolijarCorreo, esCorreo } from '@/lib/correo/direccion';
import { puedeMandarCorreos } from '@/lib/correo/mandar';
import type { Respuesta } from '@/lib/formulario';
import { pedirEnlace } from '@/lib/ingreso/olvide';
import { pedirInstalacionLista } from '@/lib/ingreso/quien-es';
import { contextoDelEnvio, responder, texto } from '@/lib/ingreso/responder';

export async function pedir(datos: FormData): Promise<Respuesta<'correo'>> {
  return responder(async () => {
    // Consulta lo mismo para todos. Si la base no responde, acá se nota.
    await pedirInstalacionLista();
    if (!puedeMandarCorreos()) redirect('/olvide-mi-contrasena');
    const correo = emprolijarCorreo(texto(datos, 'correo'));
    if (!esCorreo(correo)) {
      return {
        estado: 'revisar',
        errores: { correo: correo ? 'Ese correo no está bien escrito.' : 'Escribí tu correo.' },
      };
    }
    const { pedido } = await contextoDelEnvio(datos);
    // Después de contestar: lo que tarda no puede decir si el correo es de alguien.
    after(() => pedirEnlace(correo, { pedido }).catch((error: unknown) => console.error(error)));
    return { estado: 'bien' };
  });
}
