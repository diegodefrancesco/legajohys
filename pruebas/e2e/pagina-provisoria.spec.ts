import { createServer, type Server } from 'node:net';
import { expect, type Page, test } from '@playwright/test';
import { PARTES, seLeeSinMoverDeCostado } from './ayudas';
import { INSTALACIONES, PUERTO_ESPIA } from './instalaciones';

const EN_CONSTRUCCION = 'LegajoHYS está en construcción.';
const ENLACE = 'Ver la página de muestra';
const REGISTRO = 'Ver el registro de actividad';
const PIE = 'Hecho con LegajoHYS';

async function abrir(page: Page, instalacion: keyof typeof INSTALACIONES) {
  const respuesta = await page.goto(`http://localhost:${INSTALACIONES[instalacion].puerto}`);
  expect(respuesta?.status()).toBe(200);
  expect(respuesta?.headers()).not.toHaveProperty('x-powered-by');
  return (await respuesta?.text()) ?? '';
}

async function textos(page: Page): Promise<string[]> {
  return (await page.locator('body').innerText()).split('\n').filter((linea) => linea.trim());
}

test('en una instalación de prueba al día, lo dice', async ({ page }) => {
  await abrir(page, 'alDia');
  expect(await textos(page)).toEqual([
    EN_CONSTRUCCION,
    'Instalación de prueba. La base responde y está al día.',
    ENLACE,
    REGISTRO,
    PIE,
  ]);
  await seLeeSinMoverDeCostado(page);
});

test('si a la base le faltan cambios, lo dice', async ({ page }) => {
  await abrir(page, 'faltanCambios');
  expect(await textos(page)).toEqual([
    EN_CONSTRUCCION,
    'Instalación de prueba. La base responde, pero no está al día.',
    ENLACE,
    REGISTRO,
    PIE,
  ]);
  await seLeeSinMoverDeCostado(page);
});

test('si la base no responde, lo dice sin ningún detalle', async ({ page }) => {
  const html = await abrir(page, 'baseCaida');
  expect(await textos(page)).toEqual([
    EN_CONSTRUCCION,
    'Instalación de prueba. La base no responde.',
    ENLACE,
    REGISTRO,
    PIE,
  ]);
  expect(html).not.toMatch(/secreta|127\.0\.0\.1|ECONN|postgres/i);
  await seLeeSinMoverDeCostado(page);
});

test.describe('sin la marca', () => {
  let espia: Server;
  let conexiones = 0;

  test.beforeAll(async () => {
    espia = createServer((conexion) => {
      conexiones += 1;
      conexion.destroy();
    });
    // El teléfono y el escritorio pueden correr a la vez: el segundo espera a que se desocupe.
    await new Promise<void>((listo) => {
      const escuchar = () => espia.listen(PUERTO_ESPIA, '127.0.0.1');
      espia.on('error', () => setTimeout(escuchar, 200));
      espia.on('listening', () => listo());
      escuchar();
    });
  });

  test.afterAll(() => {
    espia.close();
  });

  test('dice solo que está en construcción, y no consulta la base', async ({ page }) => {
    const html = await abrir(page, 'sinMarca');
    expect(await textos(page)).toEqual([EN_CONSTRUCCION, PIE]);
    expect(html).not.toMatch(/secreta|instalación de prueba|la base|muestra|registro/i);
    expect(conexiones).toBe(0);
    await seLeeSinMoverDeCostado(page);
  });
});

test('la pestaña y la pantalla de inicio tienen el ícono y el nombre', async ({
  page,
  request,
}) => {
  await abrir(page, 'alDia');
  await expect(page).toHaveTitle('LegajoHYS');
  const enlaces = await page
    .locator('link[rel=icon], link[rel=apple-touch-icon], link[rel=manifest]')
    .evaluateAll((todos) =>
      todos.map((uno) => [uno.getAttribute('rel'), (uno as HTMLLinkElement).href]),
    );
  expect(enlaces.map(([rel]) => rel).sort()).toEqual(['apple-touch-icon', 'icon', 'manifest']);
  for (const [, href] of enlaces) expect((await request.get(href!)).status()).toBe(200);
  await expect(page.locator('meta[name=apple-mobile-web-app-title]')).toHaveAttribute(
    'content',
    'LegajoHYS',
  );
});

test('desde la pantalla de inicio se abre en su propia ventana', async ({ page, request }) => {
  await abrir(page, 'alDia');
  const { href } = await page
    .locator('link[rel=manifest]')
    .evaluate((enlace: HTMLLinkElement) => ({ href: enlace.href }));
  expect(await (await request.get(href)).json()).toMatchObject({
    display: 'standalone',
    start_url: '/',
    scope: '/',
  });
  // El celular deja libres sus bordes, porque la página no pide ocuparlos.
  await expect(page.locator('meta[name=viewport]')).not.toHaveAttribute('content', /viewport-fit/);
});

test('no queda nada instalado para usar sin señal', async ({ page }) => {
  await abrir(page, 'alDia');
  const instalado = await page.evaluate(async () => [
    (await navigator.serviceWorker.getRegistrations()).length,
    (await caches.keys()).length,
  ]);
  expect(instalado).toEqual([0, 0]);
});

test('en dos toques se llega a cualquier parte de la muestra', async ({ page }) => {
  await abrir(page, 'alDia');
  await page.getByRole('link', { name: ENLACE }).click();
  await expect(page).toHaveURL(/\/muestra$/);
  const partes = await page
    .locator('main a')
    .evaluateAll((todos) => todos.map((uno) => uno.getAttribute('href')));
  expect(partes.sort()).toEqual(PARTES.map((parte) => `/muestra/${parte}`).sort());
  await page.getByRole('link', { name: 'Piezas sueltas' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Piezas sueltas');
});
