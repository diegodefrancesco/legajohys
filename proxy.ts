import { type NextRequest, NextResponse } from 'next/server';
import { anotarLaIp } from '@/lib/pedido/ip';
import { PANTALLA_PEDIDA } from '@/lib/pedido/pantalla';
import { limiteDeProgramas, permisoNuevo } from '@/lib/seguridad/limite-de-programas';

const LIMITE = 'Content-Security-Policy';

/**
 * Le pone a cada visita su límite de programas, con un permiso distinto, y le dice a la pantalla
 * con qué dirección se la pidió y desde qué IP.
 */
export function proxy(pedido: NextRequest) {
  const limite = limiteDeProgramas({
    permiso: permisoNuevo(),
    alProgramar: process.env.NODE_ENV === 'development',
  });

  // Next.js lo lee del pedido, para ponerles el permiso a sus propios programas.
  const headers = new Headers(pedido.headers);
  headers.set(LIMITE, limite);
  // Siempre se pisa: lo que haya mandado quien entra no vale.
  headers.set(PANTALLA_PEDIDA, `${pedido.nextUrl.pathname}${pedido.nextUrl.search}`);
  anotarLaIp(headers);
  const respuesta = NextResponse.next({ request: { headers } });
  respuesta.headers.set(LIMITE, limite);
  return respuesta;
}

export const config = {
  // Todo, salvo los archivos ya armados, que no son páginas.
  matcher: '/((?!_next/static/).*)',
};
