import { createServer, type Server } from 'node:net';
import { expect, type Page, test } from '@playwright/test';
import { INSTALACIONES, PUERTO_ESPIA } from './instalaciones';

const EN_CONSTRUCCION = 'LegajoHYS está en construcción.';

async function abrir(page: Page, instalacion: keyof typeof INSTALACIONES) {
  const respuesta = await page.goto(`http://localhost:${INSTALACIONES[instalacion].puerto}`);
  expect(respuesta?.status()).toBe(200);
  expect(respuesta?.headers()).not.toHaveProperty('x-powered-by');
  return (await respuesta?.text()) ?? '';
}

async function textos(page: Page): Promise<string[]> {
  return (await page.locator('body').innerText()).split('\n').filter((linea) => linea.trim());
}

async function seLeeSinMoverDeCostado(page: Page): Promise<void> {
  const sobra = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(sobra).toBeLessThanOrEqual(0);
}

test('en una instalación de prueba al día, lo dice', async ({ page }) => {
  await abrir(page, 'alDia');
  expect(await textos(page)).toEqual([
    EN_CONSTRUCCION,
    'Instalación de prueba. La base responde y está al día.',
  ]);
  await seLeeSinMoverDeCostado(page);
});

test('si a la base le faltan cambios, lo dice', async ({ page }) => {
  await abrir(page, 'faltanCambios');
  expect(await textos(page)).toEqual([
    EN_CONSTRUCCION,
    'Instalación de prueba. La base responde, pero no está al día.',
  ]);
  await seLeeSinMoverDeCostado(page);
});

test('si la base no responde, lo dice sin ningún detalle', async ({ page }) => {
  const html = await abrir(page, 'baseCaida');
  expect(await textos(page)).toEqual([
    EN_CONSTRUCCION,
    'Instalación de prueba. La base no responde.',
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
    await new Promise<void>((listo) => espia.listen(PUERTO_ESPIA, '127.0.0.1', listo));
  });

  test.afterAll(() => {
    espia.close();
  });

  test('dice solo que está en construcción, y no consulta la base', async ({ page }) => {
    const html = await abrir(page, 'sinMarca');
    expect(await textos(page)).toEqual([EN_CONSTRUCCION]);
    expect(html).not.toMatch(/secreta|instalación de prueba|la base/i);
    expect(conexiones).toBe(0);
    await seLeeSinMoverDeCostado(page);
  });
});
