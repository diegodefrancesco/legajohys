import { expect, type Page, test } from '@playwright/test';
import paquete from '../../package.json' with { type: 'json' };
import { abrir, elegir, franja } from './ayudas';

const VERSION = `LegajoHYS v${paquete.version}`;
const SECCIONES = [
  'Documentos',
  'Agenda',
  'Visitas',
  'Plan de acción',
  'Capacitación',
  'Checklists',
];

const barra = (page: Page) => page.getByRole('navigation', { name: 'Secciones del lugar' });

async function nombres(page: Page, donde: string): Promise<string[]> {
  return page
    .locator(`${donde} :is(a, button):visible`)
    .evaluateAll((todos) =>
      todos.map((uno) => uno.getAttribute('aria-label') ?? uno.textContent ?? ''),
    );
}

test.describe('el marco con barra', () => {
  test('el encabezado lleva sus siete elementos, en orden', async ({ page, isMobile }) => {
    await abrir(page, '/muestra/con-barra');
    expect(await nombres(page, 'header')).toEqual([
      ...(isMobile ? ['Abrir la barra'] : []),
      'Consultora Ejemplo, ir al inicio',
      ...(isMobile ? [] : ['Contraer la barra']),
      'Empresa Ejemplo SAPlanta NorteCambiar de empresa o de lugar',
      'Configuración del lugar',
      'Buscar',
      'Agenda general: 12',
      'Avisos: 99+',
      'Tu usuario',
    ]);
    await expect(page.locator('header').getByText('99+')).toBeVisible();
  });

  test('en el celular, el lugar va en la segunda línea', async ({ page, isMobile }) => {
    await abrir(page, '/muestra/con-barra');
    const alto = async (nombre: RegExp) =>
      (await page.locator('header').getByRole('button', { name: nombre }).boundingBox())!.y;
    const [lugar, lupa] = [await alto(/Planta Norte/), await alto(/Buscar/)];
    if (isMobile) expect(lugar).toBeGreaterThan(lupa + 30);
    else expect(Math.abs(lugar - lupa)).toBeLessThan(10);
  });

  test('el encabezado queda arriba y el pie, al final', async ({ page }) => {
    await abrir(page, '/muestra/con-barra');
    const pie = page.locator('footer');
    await expect(pie).toHaveText(VERSION);
    await expect(pie).not.toBeInViewport();
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    // Casi entero: el alto de la página puede terminar en medio píxel.
    await expect(pie).toBeInViewport({ ratio: 0.99 });
    expect((await page.locator('header').boundingBox())!.y).toBe(0);
    const finDelContenido = await page
      .locator('main')
      .evaluate((uno) => uno.getBoundingClientRect().bottom);
    expect((await pie.boundingBox())!.y).toBeGreaterThanOrEqual(finDelContenido - 1);
  });

  test('en la computadora se contrae, se expande y queda como se la dejó', async ({
    page,
    browser,
    isMobile,
  }) => {
    test.skip(isMobile, 'En el celular es un panel.');
    await abrir(page, '/muestra/con-barra');
    const logo = page.getByRole('link', { name: 'Consultora Ejemplo, ir al inicio' });
    const ancho = async () => (await barra(page).boundingBox())!.width;
    const expandida = await ancho();
    expect(await nombres(page, 'nav')).toEqual([
      'Volver a las empresas',
      'Documentos',
      'Agenda99+',
      ...SECCIONES.slice(2, 5),
      'Checklists3',
    ]);

    await page.getByRole('button', { name: 'Contraer la barra' }).click();
    await expect(logo).toBeHidden();
    await expect(page.getByRole('button', { name: 'Expandir la barra' })).toBeInViewport();
    expect(await ancho()).toBeLessThan(expandida / 2);
    // Los nombres siguen para el lector de pantalla.
    await expect(barra(page).getByRole('link', { name: 'Visitas' })).toBeVisible();

    // Como si se cerrara el navegador y se volviera a entrar.
    const recordado = await page.context().storageState();
    expect(recordado.cookies).toHaveLength(1);
    expect(recordado.cookies[0]).toMatchObject({ value: 'contraida', secure: true });
    expect(recordado.cookies[0]!.expires).toBeGreaterThan(Date.now() / 1000 + 360 * 86_400);
    const otraVez = await browser.newContext({ storageState: recordado });
    const pagina = await otraVez.newPage();
    const respuesta = await abrir(pagina, '/muestra/con-barra');
    // Ya desde lo que manda el servidor: no se la ve abrirse y cerrarse.
    expect(await respuesta!.text()).toContain('data-barra="contraida"');
    await pagina.getByRole('button', { name: 'Expandir la barra' }).click();
    expect(await ancho()).toBeLessThan(expandida / 2);
    expect((await barra(pagina).boundingBox())!.width).toBe(expandida);
    expect(await (await pagina.reload())!.text()).toContain('data-barra="expandida"');
    await otraVez.close();
  });

  test('si el navegador no deja guardar, arranca expandida y sin error', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'En el celular es un panel.');
    const errores: string[] = [];
    page.on('pageerror', (error) => errores.push(error.message));
    await page.addInitScript(() => {
      Object.defineProperty(document, 'cookie', {
        get: () => '',
        set: () => {
          throw new DOMException('No se puede', 'SecurityError');
        },
      });
    });
    await abrir(page, '/muestra/con-barra');
    await page.getByRole('button', { name: 'Contraer la barra' }).click();
    await expect(page.getByRole('button', { name: 'Expandir la barra' })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('button', { name: 'Contraer la barra' })).toBeVisible();
    expect(errores).toEqual([]);
  });

  test('en el celular se abre con el botón y se cierra al elegir', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'En la computadora es una columna.');
    await abrir(page, '/muestra/con-barra');
    await expect(barra(page)).toBeHidden();
    await page.getByRole('button', { name: 'Abrir la barra' }).click();
    await expect(barra(page).getByRole('link', { name: 'Documentos' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    await barra(page).getByRole('link', { name: 'Visitas' }).click();
    await expect(barra(page)).toBeHidden();
    await expect(page).toHaveURL(/seccion=visitas/);

    await page.getByRole('button', { name: 'Abrir la barra' }).click();
    await expect(barra(page).locator('[aria-current]')).toHaveText('Visitas');
    await page.keyboard.press('Escape');
    await expect(barra(page)).toBeHidden();
  });

  test('en la computadora queda marcada la sección elegida', async ({ page, isMobile }) => {
    test.skip(isMobile, 'La del celular tiene su prueba.');
    await abrir(page, '/muestra/con-barra');
    await barra(page).getByRole('link', { name: 'Plan de acción' }).click();
    await expect(barra(page).locator('[aria-current]')).toHaveText('Plan de acción');
  });
});

test('el marco sin barra no tiene barra, ni lugar, ni engranaje', async ({ page }) => {
  await abrir(page, '/muestra/sin-barra');
  await expect(page.locator('nav')).toHaveCount(0);
  expect(await nombres(page, 'header')).toEqual([
    'Consultora Ejemplo, ir al inicio',
    'Buscar',
    'Agenda general: 12',
    'Avisos: 99+',
    'Tu usuario',
  ]);
  await expect(page.locator('footer')).toHaveText(VERSION);
});

test('el marco sin encabezado sigue en claro, y su pie no dice la versión', async ({ page }) => {
  const respuesta = await abrir(page, '/muestra/sin-encabezado');
  expect(await respuesta!.text()).not.toContain(VERSION);
  await expect(page.locator('header')).toHaveCount(0);
  await expect(page.locator('footer')).toHaveText(
    'Consultora Ejemplo · 11 0000-0000 · contacto@ejemplo.com · Hecho con LegajoHYS',
  );

  const colores = () =>
    page.evaluate(() => {
      const fondo = (donde: string) =>
        getComputedStyle(document.querySelector(donde)!).backgroundColor;
      return [fondo('body'), fondo('main button'), fondo('[role=alertdialog]')];
    });
  const abrirYMirar = async () => {
    await page.getByRole('button', { name: 'Borrar un documento' }).click();
    await expect(page.getByRole('alertdialog')).toBeVisible();
    const vistos = await colores();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('alertdialog')).toBeHidden();
    return vistos;
  };
  const claro = await abrirYMirar();
  await elegir(page, 'Oscuro');
  expect(await abrirYMirar()).toEqual(claro);

  // Y es por el marco: con esa misma elección, otro sí va en oscuro.
  await page.getByRole('link', { name: 'Volver al índice de la muestra' }).click();
  await expect(page.getByRole('heading', { name: 'Página de muestra' })).toBeVisible();
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).not.toBe(
    claro[0],
  );
});

test.describe('para quien pidió menos movimiento', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('la barra y los avisos aparecen sin animación', async ({ page, isMobile }) => {
    await abrir(page, '/muestra/con-barra');
    const duraciones = (donde: string) =>
      page.locator(donde).evaluate((uno) => {
        const { transitionDuration, animationName } = getComputedStyle(uno);
        return [transitionDuration, animationName];
      });
    if (isMobile) {
      await page.getByRole('button', { name: 'Abrir la barra' }).click();
      expect(await duraciones('[role=dialog]')).toEqual(['0s', 'none']);
    }
    await abrir(page, '/muestra/estados');
    await page.getByRole('button', { name: 'Mostrar un aviso' }).click();
    expect(await duraciones('[role=region][aria-label=Avisos] > [role=dialog]')).toEqual([
      '0s',
      'none',
    ]);
    await expect(franja(page)).toHaveCount(0);
  });
});
