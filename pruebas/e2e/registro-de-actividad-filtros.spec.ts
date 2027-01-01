import { expect, type Page, test } from '@playwright/test';
import { abrir, franja, MODOS, problemasDeAccesibilidad, seLeeSinMoverDeCostado } from './ayudas';

const RUTA = '/registro-de-actividad';
const lineas = (page: Page) => page.locator('tbody tr');
const filtrar = (page: Page) => page.getByRole('button', { name: 'Filtrar' }).click();
const sacar = (page: Page) => page.getByRole('button', { name: 'Sacar los filtros' }).click();

test('cada filtro achica la lista, y abajo dice cuántas quedan', async ({ page }) => {
  await abrir(page, RUTA);
  await page.getByLabel('Desde').fill('2026-12-07');
  await page.getByLabel('Hasta').fill('2026-12-13');
  await filtrar(page);
  await expect(page.getByText('8 líneas')).toBeVisible();
  await expect(lineas(page)).toHaveCount(8);

  await page.getByRole('combobox', { name: 'Quién' }).selectOption('Pedro Ejemplo');
  await page
    .getByRole('combobox', { name: 'Qué clase de cosa' })
    .selectOption('Borrados y anulaciones');
  await filtrar(page);
  await expect(page.getByText('3 líneas')).toBeVisible();
  for (const texto of await lineas(page).allInnerTexts()) {
    expect(texto).toMatch(/Pedro Ejemplo (borró|anuló|descartó)/);
  }

  // En la dirección no va ningún nombre.
  expect(decodeURIComponent(page.url())).not.toMatch(/Pedro|Ejemplo|@/);

  await sacar(page);
  await expect(lineas(page)).toHaveCount(25);
  expect(new URL(page.url()).search).toBe('');
  await expect(page.getByLabel('Desde')).toHaveValue('');
  await expect(page.getByRole('combobox', { name: 'Quién' })).toHaveValue('');
});

test('se puede filtrar por lo que hizo LegajoHYS y por quien no ingresó', async ({ page }) => {
  await abrir(page, RUTA);
  for (const quien of ['LegajoHYS', 'Sin usuario']) {
    await page.getByRole('combobox', { name: 'Quién' }).selectOption(quien);
    await filtrar(page);
    await expect(page.getByText(/^\d+ líneas?$/)).toBeVisible();
    await expect
      .poll(async () =>
        (await lineas(page).allInnerTexts()).every((texto) => texto.includes(quien)),
      )
      .toBe(true);
  }
});

test('los filtros siguen al pasar de página, volver atrás y recargar', async ({ page }) => {
  await abrir(page, `${RUTA}?pagina=2`);
  await page
    .getByRole('combobox', { name: 'Qué clase de cosa' })
    .selectOption('Ingresos y accesos negados');
  await filtrar(page);
  // Filtrar vuelve a la primera página.
  await expect(page).toHaveURL(`http://localhost:31001${RUTA}?clase=acceso`);
  await expect(page.getByText(/^1 a 25 de /)).toBeVisible();
  const total = await page.getByText(/^1 a 25 de /).innerText();

  await page.getByRole('link', { name: /^Siguiente/ }).click();
  await expect(page).toHaveURL(/clase=acceso&pagina=2/);
  await expect(page.getByRole('combobox', { name: 'Qué clase de cosa' })).toHaveValue('acceso');
  await page.reload();
  await expect(page.getByRole('combobox', { name: 'Qué clase de cosa' })).toHaveValue('acceso');
  await page.goBack();
  await expect(page.getByText(total)).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Qué clase de cosa' })).toHaveValue('acceso');
  await page.goBack();
  await expect(page).toHaveURL(/\?pagina=2$/);
  await expect(page.getByRole('combobox', { name: 'Qué clase de cosa' })).toHaveValue('');
});

test('sin resultados, lo dice y ofrece sacar los filtros', async ({ page }) => {
  await abrir(page, `${RUTA}?desde=2020-01-01&hasta=2020-01-02`);
  await expect(page.getByRole('heading', { name: 'No hay nada con esos filtros' })).toBeVisible();
  await page.getByRole('link', { name: 'Sacar los filtros' }).click();
  await expect(lineas(page)).toHaveCount(25);
  await expect(page.getByLabel('Desde')).toHaveValue('');
});

test('una fecha «hasta» anterior a «desde» deja el error al lado del campo', async ({ page }) => {
  await abrir(page, RUTA);
  await page.getByLabel('Desde').fill('2026-12-13');
  await page.getByLabel('Hasta').fill('2026-12-07');
  await filtrar(page);
  const hasta = page.getByLabel('Hasta');
  await expect(hasta).toHaveAttribute('aria-invalid', 'true');
  await expect(hasta).toHaveAccessibleDescription(/no puede ser anterior/);
  await expect(page.getByLabel('Desde')).not.toHaveAttribute('aria-invalid');
});

test('una fecha a medio escribir se avisa, y no filtra', async ({ page, isMobile }) => {
  test.skip(isMobile, 'En el celular, la fecha se elige en un calendario.');
  await abrir(page, RUTA);
  await page.getByLabel('Desde').focus();
  await page.keyboard.type('07');
  await filtrar(page);
  await expect(page.getByLabel('Desde')).toHaveAccessibleDescription(/Completá la fecha/);
  expect(new URL(page.url()).search).toBe('');
  await sacar(page);
  await expect(page.getByLabel('Desde')).not.toHaveAttribute('aria-invalid');
  await filtrar(page);
  await expect(page.getByLabel('Desde')).not.toHaveAttribute('aria-invalid');
});

test('un filtro mal escrito en la dirección se ignora', async ({ page }) => {
  await abrir(page, `${RUTA}?desde=ayer&quien=%27%3B--&clase=toString&pagina=-1`);
  await expect(lineas(page)).toHaveCount(25);
  await expect(page.getByText(/^1 a 25 de /)).toBeVisible();
});

for (const [caso, cortar, volver] of [
  [
    'con la red cortada',
    (page: Page) => page.context().setOffline(true),
    (page: Page) => page.context().setOffline(false),
  ],
  [
    'con wifi pero sin internet',
    (page: Page) => page.route('**/*', (pedido) => pedido.abort('connectionfailed')),
    (page: Page) => page.unroute('**/*'),
  ],
] as const) {
  test(`${caso}, filtrar deja la lista en la pantalla, y al volver anda`, async ({ page }) => {
    test.setTimeout(60_000);
    await abrir(page, RUTA);
    await page.getByRole('combobox', { name: 'Quién' }).selectOption('Pedro Ejemplo');
    await cortar(page);
    await filtrar(page);
    await expect(franja(page)).toBeVisible({ timeout: 5_000 });
    await expect(lineas(page)).toHaveCount(25);
    await volver(page);
    await expect(franja(page)).toHaveCount(0, { timeout: 10_000 });
    await page.waitForTimeout(1_500);
    // El toque de antes no cambia la pantalla, y lo elegido no se perdió.
    expect(new URL(page.url()).search).toBe('');
    await expect(page.getByRole('combobox', { name: 'Quién' })).not.toHaveValue('');
    await filtrar(page);
    await expect(page).toHaveURL(/quien=/);
    await expect(page.getByRole('button', { name: 'Filtrar' })).not.toHaveAttribute(
      'aria-disabled',
    );
  });
}

test('en el celular van uno debajo del otro; en la computadora, en una fila', async ({
  page,
  isMobile,
}) => {
  await abrir(page, RUTA);
  const alturas = await page
    .locator('form input, form select')
    .evaluateAll((todos) => todos.map((uno) => Math.round(uno.getBoundingClientRect().top)));
  expect(new Set(alturas).size).toBe(isMobile ? 4 : 1);
  await seLeeSinMoverDeCostado(page);
});

test('los filtros son accesibles, también con un error', async ({ page }) => {
  await abrir(page, `${RUTA}?desde=2026-12-13&hasta=2026-12-07`);
  for (const modo of MODOS) {
    await page.evaluate((uno) => (document.documentElement.dataset.modo = uno), modo.toLowerCase());
    expect(await problemasDeAccesibilidad(page), modo).toEqual([]);
  }
});
