import { expect, type Page, test } from '@playwright/test';
import { abrir, direccion, franja } from './ayudas';

const NO_EXISTE = 'Esto no existe, o no tenés acceso';
const EN_CONSTRUCCION = 'LegajoHYS está en construcción.';
const DE_LA_MUESTRA =
  /Página de muestra|Piezas sueltas|Marco con|Consultora Ejemplo|Planta Norte|Volver al índice/;

async function apareceLaFranja(page: Page): Promise<void> {
  await page.context().setOffline(true);
  await expect(franja(page)).toBeVisible({ timeout: 2_000 });
  await page.context().setOffline(false);
  await expect(franja(page)).toHaveCount(0, { timeout: 10_000 });
}

test('están los estados vacío, cargando, error y sin acceso', async ({ page }) => {
  await abrir(page, '/muestra/estados');
  await expect(page.getByRole('heading', { name: 'Todavía no hay documentos' })).toBeVisible();
  await expect(page.getByText('Subí el primero', { exact: false })).toBeVisible();
  await expect(page.getByText('Cargando…')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'No se pudo cargar' })).toBeVisible();
  await expect(page.getByRole('heading', { name: NO_EXISTE })).toBeVisible();
  await page.getByRole('button', { name: 'Reintentar' }).click();
  await expect(page.getByText('Se reintentó').first()).toBeVisible();
});

test('lo que no existe y la muestra sin la marca dan exactamente lo mismo', async ({ page }) => {
  const vistas = [];
  for (const [ruta, instalacion] of [
    ['/cualquier-cosa', 'sinMarca'],
    ['/muestra', 'sinMarca'],
    ['/muestra/piezas', 'sinMarca'],
    ['/muestra/con-barra?con=logo', 'sinMarca'],
    ['/cualquier-cosa', 'alDia'],
    ['/muestra/no-existe', 'alDia'],
    ['/muestra/piezas/otra', 'alDia'],
  ] as const) {
    const respuesta = await abrir(page, ruta, instalacion);
    expect(await respuesta!.text(), ruta).not.toMatch(DE_LA_MUESTRA);
    vistas.push({
      codigo: respuesta!.status(),
      titulo: await page.title(),
      pantalla: await page.locator('body').innerText(),
    });
  }
  expect(vistas[0]!.codigo).toBe(404);
  expect(vistas[0]!.pantalla).toContain(NO_EXISTE);
  for (const vista of vistas) expect(vista).toEqual(vistas[0]);
  await apareceLaFranja(page);

  await page.getByRole('link', { name: 'Volver al inicio' }).click();
  await expect(page.getByRole('heading', { name: EN_CONSTRUCCION })).toBeVisible();
});

test('sin la marca, tampoco llega nada de la muestra desde un enlace', async ({ page }) => {
  await abrir(page, '/', 'sinMarca');
  // Lo mismo que pide un enlace, que recibe la pantalla sin la página entera.
  const { url, texto } = await page.evaluate(async () => {
    const respuesta = await fetch('/muestra/piezas', { headers: { RSC: '1' } });
    return { url: respuesta.url, texto: await respuesta.text() };
  });
  expect(url).toContain('/muestra/piezas');
  expect(texto.length).toBeGreaterThan(0);
  expect(texto).not.toMatch(DE_LA_MUESTRA);

  await abrir(page, '/muestra', 'sinMarca');
  await apareceLaFranja(page);
});

test('una falla del servidor dice que no se pudo cargar, sin ningún detalle', async ({ page }) => {
  const respuesta = await abrir(page, '/muestra/estados?falla=servidor');
  expect(respuesta!.status()).toBe(500);
  expect(await respuesta!.text()).not.toContain('detalle-interno');
  await expect(page.getByRole('heading', { name: 'No se pudo cargar' })).toBeVisible();
  await expect(page.locator('footer')).toHaveText('Hecho con LegajoHYS');
  expect(await page.content()).not.toContain('detalle-interno');
  await apareceLaFranja(page);

  await page.getByRole('button', { name: 'Reintentar' }).click();
  await expect(page.getByRole('heading', { name: 'No se pudo cargar' })).toBeVisible();

  // Sigue fallando: igual se puede salir, sin los botones del navegador.
  await page.getByRole('link', { name: 'Volver al inicio' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(EN_CONSTRUCCION);
});

test('de una falla en la pantalla también se sale al inicio', async ({ page }) => {
  await abrir(page, '/muestra/estados');
  await page.getByRole('button', { name: 'Provocar una falla en la pantalla' }).click();
  await page.getByRole('link', { name: 'Volver al inicio' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(EN_CONSTRUCCION);
});

test('una falla en la pantalla también, y al reintentar anda', async ({ page }) => {
  await abrir(page, '/muestra/estados');
  await page.getByRole('button', { name: 'Provocar una falla en la pantalla' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('No se pudo cargar');
  expect(await page.locator('body').innerText()).not.toContain('detalle-interno');
  await page.getByRole('button', { name: 'Reintentar' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Estados y avisos');
});

test('una dirección rara no rompe nada', async ({ request }) => {
  for (const ruta of ['/muestra/%00', '/muestra/con-barra?con=__proto__', '/_next/inventada']) {
    expect((await request.get(direccion(ruta))).status(), ruta).toBeLessThan(500);
  }
});
