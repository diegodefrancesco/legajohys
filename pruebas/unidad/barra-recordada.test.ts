import { afterEach, describe, expect, it, vi } from 'vitest';
import { cookieDeLaBarra, leerBarra, recordarBarra } from '@/lib/aspecto/barra-recordada';

afterEach(() => vi.unstubAllGlobals());

describe('cómo quedó la barra', () => {
  it('se lee lo que se guardó', () => {
    expect(leerBarra('contraida')).toBe('contraida');
    expect(leerBarra('expandida')).toBe('expandida');
  });

  it.each([undefined, '', 'Contraida', 'contraída', ' contraida', 'si', '<script>'])(
    'con «%s», vale como expandida',
    (valor) => {
      expect(leerBarra(valor)).toBe('expandida');
    },
  );

  it('se guarda un año, solo por una dirección segura y sin ningún otro dato', () => {
    expect(cookieDeLaBarra('contraida')).toBe(
      '__Host-barra=contraida; Path=/; Max-Age=31536000; SameSite=Lax; Secure',
    );
  });

  it('si el navegador no deja guardar, no pasa nada', () => {
    const document = {
      set cookie(_: string) {
        throw new Error('SecurityError');
      },
    };
    vi.stubGlobal('document', document);
    expect(() => recordarBarra('contraida')).not.toThrow();
  });
});
