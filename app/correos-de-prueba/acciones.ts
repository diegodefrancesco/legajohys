'use server';

import { notFound } from 'next/navigation';
import { correosGuardados } from '@/lib/correo/mandar';
import { obtenerBase } from '@/lib/db/base';
import { mostrarMomento } from '@/lib/fechas';
import type { Respuesta } from '@/lib/formulario';
import { esLaDelHosting } from '@/lib/ingreso/clave-del-hosting';
import { sinContarDatos } from '@/lib/ingreso/falla';
import { conLimite } from '@/lib/ingreso/limite';
import { contextoDelEnvio, noEntro, responder, texto } from '@/lib/ingreso/responder';
import { esInstalacionDePrueba } from '@/lib/instalacion-de-prueba';
import { leerVariable } from '@/lib/variables';

export type CorreosVistos = {
  estado: 'bien';
  correos: { id: string; cuando: string; para: string; asunto: string; texto: string }[];
};

export async function ver(datos: FormData): Promise<Respuesta<'clave'> | CorreosVistos> {
  if (!esInstalacionDePrueba()) notFound();
  return responder(async () => {
    const clave = texto(datos, 'clave');
    if (!clave.trim()) return { estado: 'revisar', errores: { clave: 'Escribí la clave.' } };
    const { pedido, origen } = await contextoDelEnvio(datos);
    const respuesta = await sinContarDatos(() =>
      conLimite(
        { pedido, sobre: 'correos-de-prueba', ip: origen.ip },
        {
          comprobar: async () =>
            esLaDelHosting(clave, leerVariable('CRON_SECRET'))
              ? { buena: true, resultado: undefined }
              : { buena: false },
        },
      ),
    );
    if (respuesta.estado === 'mal') {
      return { estado: 'revisar', errores: { clave: 'La clave no es correcta.' } };
    }
    if (respuesta.estado !== 'bien') return noEntro(respuesta, '');
    const guardados = await sinContarDatos(() => correosGuardados(obtenerBase()));
    return {
      estado: 'bien',
      correos: guardados.map(({ cuando, ...correo }) => ({
        ...correo,
        cuando: mostrarMomento(cuando),
      })),
    };
  });
}
