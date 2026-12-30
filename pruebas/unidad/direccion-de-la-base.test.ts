import { Client } from 'pg';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { leerDireccion } from '@/lib/db/conexion';

const BASE = 'postgresql://ana:cl%40ve@servidor.example/base';
const leer = (direccion: string) => leerDireccion({ DATABASE_URL: direccion });

afterEach(() => vi.restoreAllMocks());

describe('la dirección de la base', () => {
  it.each(['prefer', 'require', 'verify-ca'])(
    'con sslmode=%s comprueba el certificado, y no muestra avisos',
    (modo) => {
      const avisar = vi.spyOn(process, 'emitWarning').mockImplementation(() => {});
      const direccion = leer(`${BASE}?sslmode=${modo}&channel_binding=require`);
      expect(direccion).toBe(`${BASE}?sslmode=verify-full&channel_binding=require`);
      expect(new Client({ connectionString: direccion })).toMatchObject({
        host: 'servidor.example',
        password: 'cl@ve',
        ssl: {},
      });
      expect(avisar).not.toHaveBeenCalled();
    },
  );

  it.each([
    '',
    '?sslmode=disable',
    '?sslmode=no-verify',
    '?sslmode=verify-full',
    '?channel_binding=require',
    '?uselibpqcompat=true&sslmode=require',
  ])('no cambia la que termina en «%s»', (final) => {
    expect(leer(`${BASE}${final}`)).toBe(`${BASE}${final}`);
  });
});
