import { createHash, timingSafeEqual } from 'node:crypto';

/**
 * Dice si es la clave que está en el hosting. Tarda siempre lo mismo: si no, se la podría adivinar
 * de a una letra.
 */
export function esLaDelHosting(escrita: string, puesta: string): boolean {
  const huella = (texto: string) => createHash('sha256').update(texto).digest();
  return puesta !== '' && timingSafeEqual(huella(escrita.trim()), huella(puesta));
}
