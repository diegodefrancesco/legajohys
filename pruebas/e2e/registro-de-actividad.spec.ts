import { expect, type Page, test } from '@playwright/test';
import { abrir, franja, MODOS, problemasDeAccesibilidad, seLeeSinMoverDeCostado } from './ayudas';

const RUTA = '/registro-de-actividad';

const lineas = (page: Page) => page.locator('tbody tr');

async function abrirLinea(page: Page, frase: string | RegExp) {
  await page.getByRole('button', { name: frase }).first().click();
  const ventana = page.getByRole('dialog');
  await expect(ventana).toBeVisible();
  return ventana;
}

test('muestra las 25 líneas más nuevas, en orden, y cuántas hay', async ({ page }) => {
  await abrir(page, RUTA);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Registro de actividad');
  await expect(lineas(page)).toHaveCount(25);
  await expect(page.getByText(/^1 a 25 de \d+$/)).toBeVisible();
  const momentos = await page
    .locator('tbody time')
    .evaluateAll((todos) => todos.map((uno) => uno.getAttribute('datetime')!));
  expect(momentos).toEqual(momentos.toSorted().reverse());
  await expect(lineas(page).first()).toContainText('29/12/2026, 19:49');
  await expect(lineas(page).first()).toContainText('Carla Ejemplo ingresó');
  await seLeeSinMoverDeCostado(page);
});

test('una página que no existe muestra la última', async ({ page }) => {
  await abrir(page, `${RUTA}?pagina=900`);
  await expect(lineas(page).last()).toContainText('04/11/2025');
});

test('cada línea se entiende sola, sin códigos', async ({ page }) => {
  for (const pagina of [1, 2, 3, 4]) {
    await abrir(page, `${RUTA}?pagina=${pagina}`);
    for (const texto of await lineas(page).allInnerTexts()) {
      expect(texto).not.toMatch(/undefined|null|[{}]|[0-9a-f]{8}-/);
    }
  }
});

test('la ventana dice de una fecha los dos valores, y de un texto, solo que cambió', async ({
  page,
}) => {
  await abrir(page, `${RUTA}?desde=2026-12-07&hasta=2026-12-07`);
  const ventana = await abrirLinea(page, /modificó un documento: Medición de ruido/);
  await expect(ventana.locator('dl').first().locator('div')).toHaveText([
    'VencimientoAntes: 15/12/2026. Ahora: 15/12/2027',
    'DetalleSe modificó',
  ]);
  await expect(ventana.locator('dl').last().locator('div')).toHaveText([
    'Cuándo07/12/2026, 08:32',
    'QuiénPedro Ejemplo',
    'LugarPlanta Norte',
    'EmpresaEmpresa Ejemplo SA',
    'IP198.51.100.24',
    'NavegadorChrome',
    'SistemaAndroid',
  ]);
  // Lo único que se puede hacer es cerrarla.
  await expect(ventana.getByRole('button')).toHaveCount(1);
  await ventana.getByRole('button', { name: 'Cerrar la ventana' }).click();
  await expect(ventana).toBeHidden();
  await expect(page.getByRole('button', { name: /editar|borrar|corregir/i })).toHaveCount(0);
});

test('se abre tocando cualquier parte de la línea, y con el teclado', async ({ page }) => {
  await abrir(page, RUTA);
  const ventana = page.getByRole('dialog');
  await lineas(page).first().locator('time').click();
  await expect(ventana).toBeVisible();
  // Tocar adentro no la vuelve a abrir ni la cierra.
  await ventana.getByText('Cuándo').click();
  await page.keyboard.press('Escape');
  await expect(ventana).toBeHidden();
  const boton = lineas(page).first().getByRole('button');
  await expect(boton).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(ventana).toBeVisible();
});

test('una empresa eliminada sigue con su nombre', async ({ page }) => {
  await abrir(page, `${RUTA}?desde=2026-03-01&hasta=2026-06-30`);
  await expect(
    page.getByRole('button', { name: 'Marta Ejemplo eliminó definitivamente Talleres Ejemplo SA' }),
  ).toBeVisible();
  await expect(
    lineas(page).filter({ hasText: 'archivó Taller Ejemplo' }).getByText('Talleres Ejemplo SA'),
  ).toBeVisible();
});

test('a un trabajador no lo nombra', async ({ page }) => {
  await abrir(page, `${RUTA}?desde=2026-12-14&hasta=2026-12-14`);
  await expect(page.getByRole('button', { name: 'Ana Ejemplo creó un trabajador' })).toBeVisible();
});

test('un bloqueo es una sola línea, con cuántos intentos y entre qué horas', async ({ page }) => {
  await abrir(page, `${RUTA}?desde=2026-12-19&hasta=2026-12-19`);
  await expect(lineas(page)).toHaveCount(1);
  await expect(lineas(page)).toContainText('340 intentos');
  await expect(lineas(page)).toContainText('entre las 02:00 y las 04:00');
});

test('dice que se borraron los datos de la conexión solo si fue así', async ({ page }) => {
  const SE_BORRARON = /Se borraron el \d{2}\/\d{2}\/\d{4}/;
  await abrir(page, `${RUTA}?desde=2025-11-01&hasta=2025-12-31`);
  const limpia = await abrirLinea(page, /subió un documento: Plano/);
  await expect(limpia).toContainText('Se borraron el 21/11/2026');
  await page.keyboard.press('Escape');
  await expect(limpia).toBeHidden();
  // La que no se limpió, y una firma, que los conserva siempre.
  for (const frase of [/subió un documento: Medición de iluminación/, /firmó un checklist/]) {
    const ventana = await abrirLinea(page, frase);
    await expect(ventana).toContainText('198.51.100.24');
    await expect(ventana).not.toContainText(SE_BORRARON);
    await page.keyboard.press('Escape');
    await expect(ventana).toBeHidden();
  }
});

test('un motivo con código adentro se ve como texto, y no corre', async ({ page }) => {
  await abrir(page, `${RUTA}?desde=2026-12-08&hasta=2026-12-08`);
  const ventana = await abrirLinea(page, /anuló una constancia de visita/);
  await expect(ventana).toContainText('<b>Fecha equivocada</b><script>');
  await expect(ventana.locator('b, script')).toHaveCount(0);
  await expect(page).toHaveTitle('LegajoHYS');
});

test('sin conexión, una línea a la vista se abre igual', async ({ page }) => {
  await abrir(page, RUTA);
  await page.context().setOffline(true);
  await expect(franja(page)).toBeVisible();
  const ventana = await abrirLinea(page, /Carla Ejemplo ingresó/);
  await expect(ventana).toContainText('iPhone');
});

test('sin ninguna entrada, lo dice', async ({ page }) => {
  await abrir(page, RUTA, 'sinDatos');
  await expect(page.getByRole('heading', { name: 'Todavía no hay actividad' })).toBeVisible();
  await expect(page.getByRole('table')).toHaveCount(0);
});

test('si no se puede cargar, lo dice sin ningún detalle y deja reintentar', async ({ page }) => {
  test.setTimeout(60_000);
  const respuesta = await page.goto(`http://localhost:31003${RUTA}`);
  const html = await respuesta!.text();
  const titulo = page.getByRole('heading', { name: 'No se pudo cargar' });
  await expect(titulo).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Registro de actividad');
  for (const texto of [html, await page.content()]) {
    expect(texto).not.toMatch(/secreta|127\.0\.0\.1|ECONNREFUSED|postgres/i);
  }
  await page.getByRole('button', { name: 'Reintentar' }).click();
  await expect(titulo).toBeVisible({ timeout: 15_000 });
});

test('es accesible, en claro y en oscuro', async ({ page }) => {
  test.setTimeout(60_000);
  await abrir(page, `${RUTA}?desde=2026-12-07&hasta=2026-12-07`);
  for (const modo of MODOS) {
    await page.evaluate((uno) => (document.documentElement.dataset.modo = uno), modo.toLowerCase());
    expect(await problemasDeAccesibilidad(page), modo).toEqual([]);
    const ventana = await abrirLinea(page, /modificó un documento/);
    await page.waitForTimeout(300);
    expect(await problemasDeAccesibilidad(page, '[role=dialog]'), modo).toEqual([]);
    await page.keyboard.press('Escape');
    await expect(ventana).toBeHidden();
  }
});
