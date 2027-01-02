import { expect, test } from '@playwright/test';
import { abrir, direccion } from './ayudas';
import { ADENTRO } from './sesiones';

test.use({ storageState: ADENTRO.nadie });

test('las direcciones de la herramienta de ingreso no se abren', async ({ request }) => {
  for (const ruta of ['sign-up/email', 'sign-in/email', 'get-session', 'request-password-reset']) {
    for (const method of ['GET', 'POST']) {
      const respuesta = await request.fetch(direccion(`/api/auth/${ruta}`, 'ingreso'), {
        method,
        ...(method === 'POST' && { data: { email: 'x@ejemplo.com', password: 'x', name: 'x' } }),
      });
      expect([404, 405], `${method} ${ruta}`).toContain(respuesta.status());
      expect(respuesta.headers()['set-cookie']).toBeUndefined();
    }
  }
});

test('en ninguna pantalla se ofrece registrarse', async ({ page }) => {
  for (const ruta of ['/ingresar', '/olvide-mi-contrasena', '/clave-de-emergencia']) {
    await abrir(page, ruta, 'ingreso');
    await expect(page.getByText(/registrate|crear (una )?cuenta|registrarse/i)).toHaveCount(0);
  }
});
