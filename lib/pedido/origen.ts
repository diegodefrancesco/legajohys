import { isIP } from 'node:net';
import { userAgent } from 'next/server';
import type { Entorno } from '../instalacion-de-prueba';
import { ipAnotada } from './ip';

/** Desde dónde llegó un pedido. Lo que no se sabe va vacío. */
export type Origen = { ip: string | null; navegador: string | null; sistema: string | null };

export const NAVEGADOR_DESCONOCIDO = 'Navegador desconocido';

// Solo se guardan estos nombres, y nunca el texto que mandó el aparato: lo puede inventar
// cualquiera.
const NAVEGADORES: Readonly<Record<string, string>> = {
  Chrome: 'Chrome',
  'Mobile Chrome': 'Chrome',
  Edge: 'Edge',
  Firefox: 'Firefox',
  'Mobile Firefox': 'Firefox',
  Safari: 'Safari',
  'Mobile Safari': 'Safari',
  'Samsung Browser': 'Samsung Internet',
  'Samsung Internet': 'Samsung Internet',
  Opera: 'Opera',
  'Opera Mobi': 'Opera',
};

const SISTEMAS: Readonly<Record<string, string>> = {
  Windows: 'Windows',
  'Mac OS': 'Mac',
  macOS: 'Mac',
  Android: 'Android',
  iOS: 'iPhone',
  Linux: 'Linux',
  Ubuntu: 'Linux',
  Debian: 'Linux',
  Fedora: 'Linux',
  'Chromium OS': 'Chromebook',
  'Chrome OS': 'Chromebook',
};

function deLaLista(lista: Readonly<Record<string, string>>, nombre = ''): string | null {
  return Object.hasOwn(lista, nombre) ? lista[nombre]! : null;
}

/** La IP, el navegador y el sistema desde los que llegó un pedido. Nunca falla. */
export function origenDelPedido(headers: Headers, entorno?: Entorno): Origen {
  return { ip: ipDe(headers, entorno), ...aparatoDe(headers) };
}

/** Sale solo de lo que anotó la entrada: cualquier otro encabezado lo puede inventar quien entra. */
function ipDe(headers: Headers, entorno?: Entorno): string | null {
  const ip = ipAnotada(headers, entorno) ?? '';
  // Una sola y bien escrita. Con el «%» de una red interna, la base no la acepta.
  return isIP(ip) !== 0 && !ip.includes('%') ? ip : null;
}

function aparatoDe(headers: Headers): Pick<Origen, 'navegador' | 'sistema'> {
  if (!headers.get('user-agent')?.trim()) return { navegador: null, sistema: null };
  const { browser, os, device } = userAgent({ headers });
  const sistema = deLaLista(SISTEMAS, os.name);
  return {
    navegador: deLaLista(NAVEGADORES, browser.name) ?? NAVEGADOR_DESCONOCIDO,
    sistema: sistema === 'iPhone' && device.model === 'iPad' ? 'iPad' : sistema,
  };
}
