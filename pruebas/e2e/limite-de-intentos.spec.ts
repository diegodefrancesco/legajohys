import { expect, test } from '@playwright/test';
import { abrir, problemasDeAccesibilidad } from './ayudas';
import { CONTRASENA } from './instalaciones';
import { ADENTRO, desdeOtraConexion } from './sesiones';

test.use({ storageState: ADENTRO.nadie });

test('después de 5 errores dice cuánto falta, exista o no el correo', async ({ page }) => {
  const vistas = [];
  for (const quien of ['pedro@ejemplo.com', 'inventado@ejemplo.com']) {
    await desdeOtraConexion(page);
    await abrir(page, '/ingresar', 'ingreso');
    await page.getByLabel('Correo').fill(quien);
    const boton = page.getByRole('button', { name: 'Ingresar' });
    for (let i = 1; i <= 5; i += 1) {
      await page.getByLabel('Contraseña', { exact: true }).fill(`equivocada número ${i}`);
      const llega = page.waitForResponse((una) => una.request().method() === 'POST');
      await boton.click();
      await llega;
      await expect(page.getByText('no son correctos')).toBeVisible();
      await expect(boton).not.toHaveAttribute('aria-disabled');
    }
    await page.getByLabel('Contraseña', { exact: true }).fill(CONTRASENA);
    await boton.click();
    await expect(page.getByText('Vas a poder probar de nuevo en 5 minutos.')).toBeVisible();
    vistas.push(await page.locator('main').innerText());
  }
  expect(vistas[0]).toBe(vistas[1]);
  expect(await problemasDeAccesibilidad(page)).toEqual([]);

  // Desde otra conexión, se entra enseguida.
  await desdeOtraConexion(page);
  await page.getByLabel('Correo').fill('pedro@ejemplo.com');
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Inicio');
});

test('mientras se espera, la pantalla cuenta los minutos y avisa al terminar', async ({ page }) => {
  await desdeOtraConexion(page);
  await page.clock.install();
  await abrir(page, '/ingresar', 'ingreso');
  await page.getByLabel('Correo').fill('inventado@ejemplo.com');
  await page.getByLabel('Contraseña', { exact: true }).fill('equivocada');
  for (let i = 1; i <= 6; i += 1) {
    const llega = page.waitForResponse((una) => una.request().method() === 'POST');
    await page.getByRole('button', { name: 'Ingresar' }).click();
    await llega;
    await page.clock.runFor(200);
  }
  await expect(page.getByText('en 5 minutos')).toBeVisible();
  await page.clock.runFor(2 * 60_000);
  await expect(page.getByText('en 3 minutos')).toBeVisible();
  await page.clock.runFor(2.5 * 60_000);
  await expect(page.getByText('en menos de un minuto')).toBeVisible();
  await page.clock.runFor(60_000);
  await expect(page.getByText('Ya podés probar de nuevo')).toBeVisible();
});
