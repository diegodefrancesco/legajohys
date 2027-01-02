import { createHmac, timingSafeEqual } from 'node:crypto';
import type { Entorno } from '../instalacion-de-prueba';
import { leerVariable } from '../variables';

/** Dónde anota `proxy.ts` la IP de quien entra. */
export const IP_DEL_VISITANTE = 'x-ip-del-visitante';

/** Netlify lo saca del pedido antes de la entrada, y deja la IP en un objeto propio. */
const EL_DE_NETLIFY = 'x-nf-client-connection-ip';
type ConNetlify = { Netlify?: { context?: { ip?: string } | null } };

/**
 * Anota la IP que informa el hosting. Se lee en la entrada porque un hosting puede sumar pasos
 * propios, y más adentro se ve la IP de esos pasos.
 *
 * Siempre se pisa: lo que haya mandado quien entra no vale. Y va firmada, para que tampoco valga la
 * de un pedido que llegue adentro sin pasar por la entrada. La que ya trae la firma se deja: es un
 * envío que Next.js pasa de una página a otra, y ahora viene del servidor.
 */
export function anotarLaIp(headers: Headers, entorno: Entorno = process.env): void {
  if (ipAnotada(headers, entorno)) return;
  const ip = ipDelHosting(headers, entorno)?.trim();
  const firma = ip && firmar(ip, entorno);
  headers.delete(IP_DEL_VISITANTE);
  if (firma) headers.set(IP_DEL_VISITANTE, `${firma} ${ip}`);
}

/** Sale del encabezado que nombra la variable, y en Netlify, de su objeto. */
function ipDelHosting(headers: Headers, entorno: Entorno): string | null | undefined {
  const nombre = leerVariable('ENCABEZADO_IP', entorno).toLowerCase();
  if (nombre === EL_DE_NETLIFY) return (globalThis as ConNetlify).Netlify?.context?.ip;
  return /^[\w-]+$/.test(nombre) ? headers.get(nombre) : undefined;
}

/** La IP que anotó la entrada, o nada si falta o no la firmó esta instalación. */
export function ipAnotada(headers: Headers, entorno: Entorno = process.env): string | undefined {
  const [firma = '', ip = ''] = headers.get(IP_DEL_VISITANTE)?.split(' ', 2) ?? [];
  const buena = ip && firmar(ip, entorno);
  if (!buena) return undefined;
  const [una, otra] = [Buffer.from(buena), Buffer.from(firma)];
  return una.length === otra.length && timingSafeEqual(una, otra) ? ip : undefined;
}

/** Sin la clave no hay firma: cualquiera podría hacerla. */
function firmar(ip: string, entorno: Entorno): string | undefined {
  const clave = leerVariable('BETTER_AUTH_SECRET', entorno);
  return clave ? createHmac('sha256', clave).update(`ip ${ip}`).digest('hex') : undefined;
}
