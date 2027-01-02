import type { Entorno } from '../instalacion-de-prueba';

/** Dónde anota `proxy.ts` la IP de quien entra. */
export const IP_DEL_VISITANTE = 'x-ip-del-visitante';

/**
 * Anota la IP que informa el hosting, en el encabezado que nombra la variable. Se lee en la entrada
 * porque un hosting puede sumar pasos propios, y más adentro se ve la IP de esos pasos.
 *
 * Siempre se pisa: lo que haya mandado quien entra no vale.
 */
export function anotarLaIp(headers: Headers, entorno: Entorno = process.env): void {
  const nombre = entorno.ENCABEZADO_IP?.trim() ?? '';
  const ip = /^[\w-]+$/.test(nombre) ? headers.get(nombre)?.trim() : undefined;
  headers.delete(IP_DEL_VISITANTE);
  if (ip) headers.set(IP_DEL_VISITANTE, ip);
}
