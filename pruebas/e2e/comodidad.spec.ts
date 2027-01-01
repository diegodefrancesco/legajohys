import { expect, type Page, test } from '@playwright/test';
import { abrir, PARTES, SIN_USUARIO, seLeeSinMoverDeCostado } from './ayudas';

const RUTAS = [
  '/',
  '/muestra',
  '/x',
  '/registro-de-actividad',
  ...PARTES.map((parte) => `/muestra/${parte}`),
];
const MARCOS = ['con-barra', 'sin-barra', 'sin-encabezado'];

test('en el teléfono, todo lo que se toca mide 44 píxeles como mínimo', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'Es para el dedo.');
  const chicos = () =>
    page
      // De una opción o una casilla se toca toda la etiqueta, y no solo el dibujo.
      .locator(
        'a:visible, button:visible, select:visible, input:not([type=radio], [type=checkbox]):visible, label:has(input)',
      )
      .evaluateAll((todos) =>
        todos
          .filter((uno) => uno.closest('[aria-hidden=true], [inert]') === null)
          .map((uno) => ({ uno, caja: uno.getBoundingClientRect() }))
          .filter(({ caja }) => caja.width < 43.9 || caja.height < 43.9)
          .map(({ uno, caja }) => `${uno.outerHTML.slice(0, 90)}: ${caja.width}x${caja.height}`),
      );
  const conLogoAngosto = ['con-barra', 'sin-barra'].map(
    (marco) => `/muestra/${marco}?con=logo-alto`,
  );
  for (const [ruta, instalacion] of SIN_USUARIO) {
    await abrir(page, ruta, instalacion);
    expect(await chicos(), ruta).toEqual([]);
  }
  for (const ruta of [...conLogoAngosto, ...RUTAS]) {
    await abrir(page, ruta);
    expect(await chicos(), ruta).toEqual([]);
  }
  await page.getByRole('button', { name: 'Mostrar un aviso' }).click();
  await page.getByRole('button', { name: 'Borrar un documento' }).click();
  await expect(page.getByRole('alertdialog')).toBeVisible();
  expect(await chicos()).toEqual([]);
  await abrir(page, '/muestra/con-barra');
  await page.getByRole('button', { name: 'Abrir la barra' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  expect(await chicos()).toEqual([]);
  await abrir(page, '/muestra/piezas');
  await page.getByRole('button', { name: 'Sumar un sector' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  expect(await chicos()).toEqual([]);
});

test('con el teclado se llega a todo, y siempre se ve en qué lugar se está', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'Es para la computadora.');
  test.setTimeout(60_000);
  for (const parte of PARTES) {
    await abrir(page, `/muestra/${parte}`);
    const cuantos = await page.evaluate(() => {
      const todos = document.querySelectorAll<HTMLElement>(
        // Entre las opciones y entre las pestañas se pasa con las flechas.
        'a[href], button:not([tabindex="-1"]), select, input:not([type=radio]), input[type=radio]:checked, [tabindex="0"]',
      );
      const visibles = [...todos].filter((uno) => uno.checkVisibility());
      visibles.forEach((uno, i) => (uno.dataset.orden = String(i)));
      return visibles.length;
    });
    const recorridos = new Set<string>();
    // Alguna vez de más: en una fecha se pasa por el día, el mes y el año.
    const deMas = 5 * Math.max(1, await page.locator('input[type=date]').count());
    for (let i = 0; recorridos.size < cuantos && i < cuantos + deMas; i += 1) {
      await page.keyboard.press('Tab');
      const donde = await page.evaluate(() => {
        const uno = document.activeElement as HTMLElement;
        const { outlineStyle, outlineWidth } = getComputedStyle(uno);
        const techo = document.querySelector('header')?.getBoundingClientRect().bottom ?? 0;
        const caja = uno.getBoundingClientRect();
        return {
          orden: uno.dataset.orden ?? uno.outerHTML.slice(0, 90),
          seVe: outlineStyle !== 'none' && Number.parseFloat(outlineWidth) >= 2,
          tapado:
            !uno.closest('header, nav[aria-label="Secciones del lugar"]') && caja.bottom <= techo,
          afuera: caja.bottom <= 0 || caja.top >= window.innerHeight,
        };
      });
      expect(donde, `${parte}: ${donde.orden}`).toMatchObject({
        seVe: true,
        tapado: false,
        afuera: false,
      });
      recorridos.add(donde.orden);
    }
    expect(recorridos, parte).toEqual(new Set(Array.from({ length: cuantos }, (_, i) => `${i}`)));
  }
});

test('a 320 píxeles, y con la letra al doble, no hay que mover la pantalla de costado', async ({
  page,
}) => {
  test.setTimeout(60_000);
  const conLaLetraAlDoble = () =>
    page.evaluate(() => {
      document.documentElement.style.fontSize = '200%';
    });
  for (const ruta of [...RUTAS, ...MARCOS.map((marco) => `/muestra/${marco}?con=nombres-largos`)]) {
    await abrir(page, ruta);
    await conLaLetraAlDoble();
    await seLeeSinMoverDeCostado(page);

    const tamano = page.viewportSize()!;
    await page.setViewportSize({ width: 320, height: 640 });
    await seLeeSinMoverDeCostado(page);
    await page.evaluate(() => document.documentElement.removeAttribute('style'));
    await seLeeSinMoverDeCostado(page);
    await page.setViewportSize(tamano);
  }
});

async function losIconosSeVen(page: Page, isMobile: boolean): Promise<void> {
  // En el celular, los otros dos están en el menú del usuario.
  const deLaComputadora = isMobile ? [] : [/^Agenda general/, /^Avisos/];
  for (const nombre of [/^Buscar/, ...deLaComputadora, /^Tu usuario/]) {
    await expect(page.locator('header').getByRole('button', { name: nombre })).toBeInViewport({
      ratio: 1,
    });
  }
}

test('un nombre muy largo se corta, sin empujar lo demás', async ({ page, isMobile }) => {
  await abrir(page, '/muestra/con-barra?con=nombres-largos');
  await losIconosSeVen(page, isMobile);
  const tarjeta = page.locator('header').getByRole('button', { name: /Planta Norte/ });
  await expect(tarjeta).toBeInViewport({ ratio: 1 });
  const cortado = await page
    .locator('header')
    .getByText(/^Consultora Ejemplo de/)
    .evaluate((uno) => [
      uno.scrollWidth > uno.clientWidth,
      getComputedStyle(uno).textOverflow,
      uno.closest('a')!.title,
    ]);
  expect(cortado.slice(0, 2)).toEqual([true, 'ellipsis']);
  expect(cortado[2]).toContain('del Litoral');
});

for (const [logo, proporcion] of [
  ['logo-ancho', 12],
  ['logo-alto', 1 / 6],
] as const) {
  test(`el ${logo} entra completo y sin deformarse`, async ({ page, isMobile }) => {
    for (const marco of ['con-barra', 'sin-barra']) {
      await abrir(page, `/muestra/${marco}?con=${logo}`);
      const imagen = page.locator('header img');
      await expect(imagen).toBeInViewport({ ratio: 1 });
      const caja = (await imagen.boundingBox())!;
      expect(caja.width / caja.height / proporcion).toBeCloseTo(1, 1);
      const alto = (await page.locator('header').boundingBox())!.height;
      expect(caja.height).toBeLessThan(alto);
      expect(caja.height).toBeLessThanOrEqual(40);
      expect(caja.width).toBeLessThanOrEqual(200);
      await losIconosSeVen(page, isMobile);
    }
  });
}

test('en oscuro, el logo va sobre un recuadro blanco', async ({ page }) => {
  await abrir(page, '/muestra/sin-barra?con=logo');
  const fondo = () =>
    page.locator('header img').evaluate((uno) => getComputedStyle(uno).backgroundColor);
  expect(await fondo()).toBe('rgba(0, 0, 0, 0)');
  await page.getByRole('radio', { name: 'Oscuro' }).check();
  expect(await fondo()).toBe('rgb(255, 255, 255)');
});
