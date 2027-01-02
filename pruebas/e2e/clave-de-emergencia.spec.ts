import { expect, test } from '@playwright/test';
import { abrir, problemasDeAccesibilidad } from './ayudas';
import { CLAVE_DE_EMERGENCIA } from './instalaciones';
import { ADENTRO, desdeOtraConexion } from './sesiones';

test.use({ storageState: ADENTRO.nadie });
test.beforeEach(({ page }) => desdeOtraConexion(page));

const ENTRADA = 'Entrar con la clave de emergencia';

test('sin la variable no hay entrada, y su dirección no existe', async ({ page }) => {
  await abrir(page, '/ingresar');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ingresar');
  await expect(page.getByText(/emergencia/i)).toHaveCount(0);
  const respuesta = await abrir(page, '/clave-de-emergencia');
  expect(respuesta!.status()).toBe(404);
  expect(await respuesta!.text()).not.toMatch(/emergencia[^"\\]/i);
});

test('si es muy corta, lo dice sin mostrarla, y se puede volver', async ({ page }) => {
  const respuesta = await abrir(page, '/clave-de-emergencia', 'sinActividad');
  await expect(page.locator('main')).toContainText('CLAVE_DE_EMERGENCIA');
  await expect(page.locator('main')).toContainText('20 caracteres o más');
  expect(await respuesta!.text()).not.toContain('corta-y-secreta');
  await expect(page.locator('footer')).toContainText('Consultora Ejemplo');
  expect(await problemasDeAccesibilidad(page)).toEqual([]);
  const volver = page.getByRole('link', { name: 'Volver al ingreso' });
  const medio = async (que: typeof volver) => {
    const { x, width } = (await que.boundingBox())!;
    return x + width / 2;
  };
  expect(Math.abs((await medio(volver)) - (await medio(page.locator('h1'))))).toBeLessThan(1);
  await volver.click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ingresar');
});

test('un propietario entra con ella, una sola vez', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Se gasta al usarla.');
  test.setTimeout(60_000);
  const titulo = page.getByRole('heading', { level: 1 });
  const usar = async (correo: string, clave = CLAVE_DE_EMERGENCIA) => {
    await abrir(page, '/ingresar', 'ingreso');
    await page.getByRole('link', { name: ENTRADA }).click();
    await expect(titulo).toHaveText(ENTRADA);
    await page.getByLabel('Correo').fill(correo);
    await page.getByLabel('Clave de emergencia', { exact: true }).fill(clave);
    await page.getByLabel('Contraseña nueva', { exact: true }).fill('mate río lámpara verde');
    await page.getByRole('button', { name: 'Cambiar la contraseña y entrar' }).click();
  };
  const vistas = [];
  for (const [correo, clave] of [
    ['pedro@ejemplo.com'],
    ['nadie@ejemplo.com'],
    ['ana@ejemplo.com', 'otra-clave-cualquiera'],
  ] as const) {
    await usar(correo, clave);
    await expect(page.getByText('no son correctos, o esa clave ya se usó')).toBeVisible();
    vistas.push(await page.locator('main').innerText());
  }
  expect(new Set(vistas).size).toBe(1);
  expect(await problemasDeAccesibilidad(page)).toEqual([]);

  await usar('ana@ejemplo.com');
  await expect(titulo).toHaveText('Inicio');
  await expect(page.getByRole('button', { name: 'Tu usuario, AE' })).toBeVisible();

  await page.context().clearCookies();
  await usar('ana@ejemplo.com');
  await expect(page.getByText('no son correctos, o esa clave ya se usó')).toBeVisible();
});
