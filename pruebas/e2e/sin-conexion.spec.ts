import { expect, type Page, test } from '@playwright/test';
import { abrir, franja } from './ayudas';

const ESCRITO = 'Lo que se estaba escribiendo';

const CORTES = {
  'con la red cortada': {
    cortar: (page: Page) => page.context().setOffline(true),
    volver: (page: Page) => page.context().setOffline(false),
    seNotaSolo: true,
  },
  'con wifi pero sin internet': {
    cortar: (page: Page) => page.route('**/*', (pedido) => pedido.abort('connectionfailed')),
    volver: (page: Page) => page.unroute('**/*'),
    // El aparato cree que tiene conexión: se descubre al tocar algo.
    seNotaSolo: false,
  },
};

for (const [caso, { cortar, volver, seNotaSolo }] of Object.entries(CORTES)) {
  test(`${caso}, un enlace no saca de la pantalla ni borra lo escrito`, async ({ page }) => {
    test.setTimeout(60_000);
    await abrir(page, '/muestra/con-barra');
    const direccion = page.url();
    const campo = page.getByLabel('Un campo para escribir');
    const enlace = page.getByRole('link', { name: 'Volver al índice de la muestra' });
    await campo.fill(ESCRITO);
    await expect(franja(page)).toHaveCount(0);

    await cortar(page);
    if (seNotaSolo) await expect(franja(page)).toBeVisible({ timeout: 2_000 });
    await enlace.click();
    await expect(franja(page)).toBeVisible({ timeout: 2_000 });
    await expect(franja(page)).toHaveText('Sin conexión');
    await enlace.click();
    await page.waitForTimeout(1_000);
    expect(page.url()).toBe(direccion);
    await expect(campo).toHaveValue(ESCRITO);

    await volver(page);
    await expect(franja(page)).toHaveCount(0, { timeout: 10_000 });
    // El toque de antes no puede cambiar la pantalla ahora.
    await page.waitForTimeout(1_500);
    expect(page.url()).toBe(direccion);
    await expect(campo).toHaveValue(ESCRITO);

    await enlace.click();
    await expect(page.getByRole('heading', { name: 'Página de muestra' })).toBeVisible();
  });
}

for (const [marco, enlace, llega] of [
  ['con-barra', /^Siguiente/, /pagina=2/],
  ['sin-barra', 'Con logo', /con=logo$/],
  ['sin-encabezado', 'Con logo', /con=logo$/],
] as const) {
  test(`en ${marco}, un cambio que ya terminó no se cancela al cortarse la conexión`, async ({
    page,
  }) => {
    await abrir(page, `/muestra/${marco}`);
    await page.getByRole('link', { name: enlace, exact: true }).click();
    await expect(page).toHaveURL(llega);
    await page.waitForTimeout(500);
    await page.evaluate(() => {
      const original = history.replaceState.bind(history);
      history.replaceState = (...todo) => {
        document.title = 'Se canceló';
        original(...todo);
      };
    });
    await page.context().setOffline(true);
    await expect(franja(page)).toBeVisible();
    await page.waitForTimeout(300);
    await expect(page).not.toHaveTitle('Se canceló');
  });
}

test('con wifi pero sin internet, elegir en el menú del celular tampoco borra nada', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'El menú que se cierra al elegir es el del celular.');
  await abrir(page, '/muestra/con-barra');
  const direccion = page.url();
  await page.getByLabel('Un campo para escribir').fill(ESCRITO);
  await CORTES['con wifi pero sin internet'].cortar(page);
  await page.getByRole('button', { name: 'Abrir la barra' }).click();
  await page.getByRole('link', { name: 'Visitas' }).click();
  await expect(franja(page)).toBeVisible({ timeout: 2_000 });
  await CORTES['con wifi pero sin internet'].volver(page);
  await expect(franja(page)).toHaveCount(0, { timeout: 10_000 });
  await page.waitForTimeout(1_500);
  expect(page.url()).toBe(direccion);
  await expect(page.getByLabel('Un campo para escribir')).toHaveValue(ESCRITO);
});

test('la franja no tapa el encabezado ni lo que se está escribiendo', async ({ page }) => {
  await abrir(page, '/muestra/con-barra');
  const campo = page.getByLabel('Un campo para escribir');
  await campo.focus();
  // El campo queda justo debajo del encabezado, donde va a aparecer la franja.
  await campo.evaluate((uno) => {
    const techo = document.querySelector('header')!.getBoundingClientRect().bottom;
    const cuanto = uno.getBoundingClientRect().top - techo - 2;
    // En el celular se mueve la página, y en la computadora, solo el contenido.
    window.scrollBy(0, cuanto);
    if (window.scrollY === 0) document.querySelector('main')!.parentElement!.scrollBy(0, cuanto);
  });
  await page.context().setOffline(true);
  await expect(franja(page)).toBeVisible();
  const medidas = () =>
    page.evaluate(() => {
      const caja = (donde: Element) => donde.getBoundingClientRect();
      const banda = caja(document.querySelector('[role=status] > [data-franja]')!);
      return {
        // En el celular, la línea del lugar puede estar escondida: termina donde termina ella.
        debajoDelEncabezado:
          banda.top -
          Math.min(
            caja(document.querySelector('header')!).bottom,
            window.innerWidth < 768
              ? caja(document.querySelector('[data-lugar]')!).bottom
              : Infinity,
          ),
        lugarHastaElCampo: caja(document.activeElement!).top - banda.bottom,
      };
    });
  await expect.poll(async () => (await medidas()).lugarHastaElCampo).toBeGreaterThanOrEqual(0);
  await expect
    .poll(async () => Math.abs((await medidas()).debajoDelEncabezado))
    .toBeLessThanOrEqual(0.5);
});

test('mientras hay conexión, no se consulta nada al servidor', async ({ page }) => {
  await abrir(page, '/muestra/con-barra');
  const pedidos: string[] = [];
  page.on('request', (pedido) => pedidos.push(`${pedido.method()} ${pedido.url()}`));
  // Más que lo que tarda la espera más larga entre dos intentos.
  await page.waitForTimeout(5_000);
  await page.getByRole('link', { name: 'Logo muy ancho' }).hover();
  await page.waitForTimeout(500);
  expect(pedidos).toEqual([]);
});
