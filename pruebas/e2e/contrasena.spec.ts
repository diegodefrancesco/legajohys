import { expect, test } from '@playwright/test';
import { abrir } from './ayudas';
import { ADENTRO } from './sesiones';

test.use({ storageState: ADENTRO.nadie });

test('la contraseña se ve con su botón, y se vuelve a tapar', async ({ page }) => {
  await abrir(page, '/clave-de-emergencia', 'ingreso');
  const campo = page.getByLabel('Contraseña nueva', { exact: true });
  await expect(campo).toHaveAccessibleDescription(/una frase de tres o cuatro palabras/);
  await expect(campo).toHaveAttribute('autocomplete', 'new-password');
  await campo.fill('mate río lámpara verde');
  await expect(campo).toHaveAttribute('type', 'password');
  await page.getByRole('button', { name: 'Ver: Contraseña nueva' }).click();
  await expect(campo).toHaveAttribute('type', 'text');
  await expect(campo).toHaveValue('mate río lámpara verde');
  await page.getByRole('button', { name: 'Tapar: Contraseña nueva' }).click();
  await expect(campo).toHaveAttribute('type', 'password');
  // La clave del hosting no es una contraseña: el gestor no la tiene que guardar.
  await expect(page.getByLabel('Clave de emergencia', { exact: true })).toHaveAttribute(
    'autocomplete',
    'off',
  );
});

test('se puede pegar, con espacios y tildes', async ({ page, context, isMobile }) => {
  test.skip(isMobile, 'El portapapeles de la prueba es el de la computadora.');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await abrir(page, '/clave-de-emergencia', 'ingreso');
  const campo = page.getByLabel('Contraseña nueva', { exact: true });
  await page.evaluate(() => navigator.clipboard.writeText('mate río lámpara verde'));
  await campo.focus();
  await page.keyboard.press('ControlOrMeta+V');
  await expect(campo).toHaveValue('mate río lámpara verde');
});
