export type EstadoDeLaBarra = 'contraida' | 'expandida';

/** Dónde se recuerda. No dice nada de ninguna empresa ni de ningún usuario. */
export const COOKIE_DE_LA_BARRA = '__Host-barra';

const UN_ANO = 365 * 24 * 60 * 60;

/** Cualquier cosa que no sea `contraida`, o que no haya nada, vale como expandida. */
export function leerBarra(valor: string | undefined): EstadoDeLaBarra {
  return valor === 'contraida' ? 'contraida' : 'expandida';
}

/** Lo que se le pide al navegador que recuerde. Sin una dirección segura, no lo guarda. */
export function cookieDeLaBarra(estado: EstadoDeLaBarra): string {
  return `${COOKIE_DE_LA_BARRA}=${estado}; Path=/; Max-Age=${UN_ANO}; SameSite=Lax; Secure`;
}

/** La recuerda en este navegador. Si no lo deja, la próxima vez arranca expandida. */
export function recordarBarra(estado: EstadoDeLaBarra): void {
  try {
    document.cookie = cookieDeLaBarra(estado);
  } catch {
    // No es un problema para quien la usa: no hay nada que avisar.
  }
}
