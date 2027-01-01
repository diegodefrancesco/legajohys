import { describe, expect, it } from 'vitest';
import { limiteDeProgramas, permisoNuevo } from '@/lib/seguridad/limite-de-programas';

function reglas(limite: string): Record<string, string[]> {
  return Object.fromEntries(
    limite.split('; ').map((regla) => {
      const [nombre = '', ...valores] = regla.split(' ');
      return [nombre, valores];
    }),
  );
}

describe('el límite de programas', () => {
  it('permite solo lo propio y lo que lleva el permiso de esa visita', () => {
    expect(reglas(limiteDeProgramas({ permiso: 'abc' }))).toEqual({
      'default-src': ["'self'"],
      'script-src': ["'self'", "'nonce-abc'"],
      'style-src': ["'self'", "'nonce-abc'"],
      'img-src': ["'self'", 'data:', 'blob:'],
      'font-src': ["'self'"],
      'object-src': ["'none'"],
      'base-uri': ["'none'"],
      'form-action': ["'self'"],
      'frame-ancestors': ["'none'"],
    });
  });

  it('se afloja solo al programar, y solo para lo que necesita Next.js ahí', () => {
    const limite = reglas(limiteDeProgramas({ permiso: 'abc', alProgramar: true }));
    expect(limite['script-src']).toEqual(["'self'", "'nonce-abc'", "'unsafe-eval'"]);
    expect(limite['style-src']).toEqual(["'self'", "'nonce-abc'"]);
  });

  it('no nombra la dirección de ningún hosting ni de otro sitio', () => {
    expect(limiteDeProgramas({ permiso: 'abc' })).not.toMatch(/https?:|\*|\.(com|app|net|dev)\b/);
  });

  it('da un permiso distinto en cada visita, imposible de adivinar', () => {
    const permisos = new Set(Array.from({ length: 1000 }, permisoNuevo));
    expect(permisos.size).toBe(1000);
    for (const permiso of permisos) {
      expect(permiso).toMatch(/^[A-Za-z0-9+/]+=*$/);
      expect(atob(permiso)).toHaveLength(16);
    }
  });
});
