import { expect, test } from '@playwright/test';
import { abrir, PARTES, problemasDeAccesibilidad, seLeeSinMoverDeCostado } from './ayudas';

test('dice que todavía no hay empresas, con la consultora y quién entró', async ({ page }) => {
  const respuesta = await abrir(page, '/', 'sinMarca');
  expect(respuesta!.status()).toBe(200);
  expect(respuesta!.headers()).not.toHaveProperty('x-powered-by');
  await expect(page.getByRole('heading', { name: 'Todavía no hay empresas' })).toBeVisible();
  await expect(page.locator('header')).toContainText('Consultora Ejemplo');
  await expect(page.locator('footer')).toContainText('Consultora Ejemplo');
  await expect(page.locator('footer')).toContainText(/LegajoHYS v\d/);
  // Lo de las pruebas no se ofrece en una instalación real.
  await expect(page.locator('main a')).toHaveCount(0);
  await seLeeSinMoverDeCostado(page);
  expect(await problemasDeAccesibilidad(page)).toEqual([]);

  await page.getByRole('button', { name: 'Tu usuario, ME' }).click();
  const menu = page.getByRole('menu');
  await expect(menu).toContainText('Marta Ejemplo');
  await expect(menu).toContainText('marta@ejemplo.com');
  // Lo que todavía no anda no se dibuja.
  await expect(
    menu.getByRole('menuitem', { name: /perfil|usuarios|configuraci|modo/i }),
  ).toHaveCount(0);
});

for (const instalacion of ['baseCaida', 'faltanCambios'] as const) {
  test(`en ${instalacion}, dice que no se pudo cargar, sin ningún detalle`, async ({ page }) => {
    test.setTimeout(60_000);
    const respuesta = await abrir(page, '/', instalacion);
    expect(respuesta!.status()).toBe(500);
    const html = await respuesta!.text();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('No se pudo cargar');
    await expect(page.getByRole('button', { name: 'Reintentar' })).toBeVisible();
    for (const texto of [html, await page.content()]) {
      expect(texto).not.toMatch(/secreta|127\.0\.0\.1|ECONN|postgres|sesiones|42P01/i);
    }
    await seLeeSinMoverDeCostado(page);
  });
}

test('la pestaña y la pantalla de inicio tienen el ícono y el nombre', async ({
  page,
  request,
}) => {
  await abrir(page, '/');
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
  await abrir(page, '/');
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
  await abrir(page, '/');
  const instalado = await page.evaluate(async () => [
    (await navigator.serviceWorker.getRegistrations()).length,
    (await caches.keys()).length,
  ]);
  expect(instalado).toEqual([0, 0]);
});

test('en dos toques se llega a cualquier parte de la muestra', async ({ page }) => {
  await abrir(page, '/');
  await page.getByRole('link', { name: 'Página de muestra' }).click();
  await expect(page).toHaveURL(/\/muestra$/);
  const partes = await page
    .locator('main a')
    .evaluateAll((todos) => todos.map((uno) => uno.getAttribute('href')));
  expect(partes.sort()).toEqual(PARTES.map((parte) => `/muestra/${parte}`).sort());
  await page.getByRole('link', { name: 'Piezas sueltas' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Piezas sueltas');
});
