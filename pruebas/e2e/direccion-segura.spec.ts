import { expect, test } from '@playwright/test';
import { direccion } from './ayudas';

test('el navegador recuerda entrar siempre por https, sin alcanzar a los subdominios', async ({
  request,
}) => {
  for (const ruta of ['/', '/ingresar', '/cualquier-cosa', '/icon.svg']) {
    const respuesta = await request.get(direccion(ruta), { maxRedirects: 0 });
    expect(respuesta.headers()['strict-transport-security'], ruta).toBe('max-age=31536000');
  }
});
