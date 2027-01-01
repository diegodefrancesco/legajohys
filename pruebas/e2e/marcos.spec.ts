import { devices, expect, type Page, test } from '@playwright/test';
import paquete from '../../package.json' with { type: 'json' };
import { abrir, elegir, franja, PARTES, problemasDeAccesibilidad } from './ayudas';
import { sinLaSesion } from './sesiones';

const VERSION = `LegajoHYS v${paquete.version.replace(/\.0$/, '')}`;
const CONSULTORA = 'Consultora Ejemplo · 11 0000-0000 · contacto@ejemplo.com';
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
  test('el encabezado lleva sus elementos, en orden', async ({ page, isMobile }) => {
    await abrir(page, '/muestra/con-barra');
    expect(await nombres(page, 'header')).toEqual([
      ...(isMobile ? ['Abrir la barra'] : []),
      'Consultora Ejemplo, ir al inicio',
      ...(isMobile ? [] : ['Contraer la barra']),
      'Empresa Ejemplo SAPlanta Norte, ver los datos',
      'Buscar',
      ...(isMobile
        ? ['Tu usuario, DF, hay pendientes']
        : ['Agenda general: 12', 'Avisos: 99+', 'Tu usuario, DF']),
    ]);
    await expect(page.locator('header').getByText('Planta Norte')).toBeVisible();
    await expect(page.locator('header').getByText('99+')).toBeVisible({ visible: !isMobile });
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
    await expect(pie).toHaveText(`${CONSULTORA}${VERSION}`);
    await expect(pie).not.toBeInViewport();
    await pie.evaluate((uno) => uno.scrollIntoView({ block: 'end' }));
    // Casi entero: el alto de la página puede terminar en medio píxel.
    await expect(pie).toBeInViewport({ ratio: 0.98 });
    expect((await page.locator('header').boundingBox())!.y).toBe(0);
    const finDelContenido = await page
      .locator('main')
      .evaluate((uno) => uno.getBoundingClientRect().bottom);
    expect((await pie.boundingBox())!.y).toBeGreaterThanOrEqual(finDelContenido - 1);
  });

  test.describe('en el celular, la línea del lugar', () => {
    test.skip(({ isMobile }) => !isMobile, 'Es del celular.');

    const linea = (page: Page) =>
      page.locator('header').getByRole('button', { name: /Planta Norte/ });
    const mover = async (page: Page, cuanto: number) => {
      await page.mouse.move(180, 400);
      await page.mouse.wheel(0, cuanto);
    };
    const abajo = (page: Page) => linea(page).evaluate((una) => una.getBoundingClientRect().bottom);

    for (const width of [320, 360, 390]) {
      test(`va de lado a lado, se esconde al bajar y vuelve al subir, a ${width}`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 700 });
        await abrir(page, '/muestra/con-barra');
        const titulo = () =>
          page.locator('h1').evaluate((uno) => uno.getBoundingClientRect().top + window.scrollY);
        const alEntrar = await titulo();
        expect(await linea(page).boundingBox()).toMatchObject({ x: 0, y: 56, width });

        await mover(page, 500);
        await expect.poll(() => abajo(page)).toBe(56);
        // El contenido no saltó, y se puede tocar lo que quedó donde estaba la línea.
        expect(await titulo()).toBe(alEntrar);
        expect(
          await page.evaluate(() => document.elementFromPoint(100, 90)!.closest('header')),
        ).toBeNull();

        await mover(page, -60);
        await expect.poll(() => abajo(page)).toBe(100);
        await mover(page, 200);
        await expect.poll(() => abajo(page)).toBe(56);
        await mover(page, -2000);
        await expect.poll(() => abajo(page)).toBe(100);
      });
    }

    test('la barra empieza debajo de lo que se ve, y tocar afuera solo la cierra', async ({
      page,
    }) => {
      await abrir(page, '/muestra/con-barra');
      const panel = page.getByRole('dialog', { name: 'Secciones' });
      const abrirLaBarra = async () => {
        await page.touchscreen.tap(26, 32);
        await expect(panel).toBeVisible();
        // Hasta que termina de deslizarse.
        await expect.poll(async () => (await panel.boundingBox())!.x).toBe(0);
      };
      const arriba = async () => (await panel.boundingBox())!.y;
      // El botón queda sombreado mientras está abierta, y no después.
      const fondo = () =>
        page
          .locator('header button[aria-haspopup=dialog]')
          .first()
          .evaluate((uno) => getComputedStyle(uno).backgroundColor);
      const cerrada = await fondo();
      await abrirLaBarra();
      expect(await arriba()).toBe(100);
      expect(await fondo()).not.toBe(cerrada);
      // «Volver» sigue la línea de las secciones, y la cruz va en su fila, a la derecha.
      const caja = async (nombre: string) =>
        (await panel
          .getByRole(/^(Volver|Cerrar)/.test(nombre) ? 'button' : 'link', { name: nombre })
          .boundingBox())!;
      const [volver, cruz, documentos] = [
        await caja('Volver'),
        await caja('Cerrar la barra'),
        await caja('Documentos'),
      ];
      expect(volver.x).toBe(documentos.x);
      expect(cruz.y).toBe(volver.y);
      expect(cruz.x + cruz.width).toBe(documentos.x + documentos.width);
      await panel.getByRole('button', { name: 'Cerrar la barra' }).click();
      await expect(panel).toBeHidden();
      expect(await fondo()).toBe(cerrada);

      await mover(page, 500);
      await expect.poll(() => abajo(page)).toBe(56);
      await abrirLaBarra();
      expect(await arriba()).toBe(56);
      // Con la barra abierta, lo de atrás no se mueve.
      await page.mouse.move(page.viewportSize()!.width - 5, 400);
      await page.mouse.wheel(0, 300);
      await page.waitForTimeout(200);
      expect(await page.evaluate(() => window.scrollY)).toBe(500);
      // Donde están las iniciales: no se abre su menú.
      await page.touchscreen.tap(page.viewportSize()!.width - 38, 32);
      await expect(panel).toBeHidden();
      await expect(page.getByRole('menu')).toHaveCount(0);
    });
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
    expect(await nombres(page, 'nav[aria-label="Secciones del lugar"]')).toEqual([
      'Volver',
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
    const todo = await page.context().storageState();
    const recordado = { ...todo, cookies: sinLaSesion(todo.cookies) };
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

test('el menú del usuario lleva sus datos y sus entradas, en orden', async ({ page, isMobile }) => {
  await abrir(page, '/muestra/con-barra');
  const boton = page.getByRole('button', { name: 'Tu usuario, DF' });
  await expect(boton).toHaveText('DF');
  await boton.click();
  const menu = page.getByRole('menu');
  await expect(menu).toContainText('Dana Ficticia');
  await expect(menu).toContainText('dana@ejemplo.com');
  await expect(menu.getByRole('menuitem')).toHaveText([
    ...(isMobile ? ['Agenda general12', 'Avisos99+'] : []),
    'Mi perfil',
    'Usuarios y grupos',
    'Configuración',
    'Registro de actividad',
    'Modo oscuro',
    ...(isMobile ? ['Instalar en el celular'] : []),
    'Cerrar sesión',
  ]);
  await expect(menu.getByRole('separator')).toHaveCount(isMobile ? 4 : 3);
  // Casi entero: su ancho puede terminar en una fracción de píxel.
  await expect(menu).toBeInViewport({ ratio: 0.99 });
  // Solo el menú: a su lado, la librería pone marcas invisibles que devuelven el foco.
  expect(await problemasDeAccesibilidad(page, '[role=menu]')).toEqual([]);

  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(boton).toBeFocused();
  // Con el teclado se abre, se recorre y se elige.
  await page.keyboard.press('Enter');
  await expect(menu.getByRole('menuitem').first()).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(menu).toBeHidden();
});

test('desde el menú se pasa a oscuro y se vuelve, y queda al cambiar de pantalla', async ({
  page,
}) => {
  await abrir(page, '/muestra/con-barra');
  const raiz = page.locator('html');
  const elegirDelMenu = async (nombre: string) => {
    await page.getByRole('button', { name: 'Tu usuario, DF' }).click();
    await page.getByRole('menuitem', { name: nombre }).click();
  };
  await elegirDelMenu('Modo oscuro');
  await expect(raiz).toHaveAttribute('data-modo', 'oscuro');
  await expect(page.getByRole('radio', { name: 'Oscuro' })).toBeChecked();
  await page.getByRole('link', { name: 'Volver al índice de la muestra' }).click();
  await expect(page).toHaveURL(/\/muestra$/);
  await elegirDelMenu('Modo claro');
  await expect(raiz).toHaveAttribute('data-modo', 'claro');
});

test.describe('instalar en el celular', () => {
  test.skip(({ isMobile }) => !isMobile, 'En la computadora no aparece.');

  const entrada = (page: Page) => page.getByRole('menuitem', { name: 'Instalar en el celular' });
  const abrirElMenu = (page: Page) => page.getByRole('button', { name: 'Tu usuario, DF' }).click();

  for (const [aparato, paso, userAgent] of [
    ['Android', 'Agregar a la pantalla principal', undefined],
    ['iPhone', 'Agregar a inicio', devices['iPhone 15'].userAgent],
  ] as const) {
    test(`si el navegador no la instala, muestra los pasos de ${aparato}`, async ({ browser }) => {
      const contexto = await browser.newContext({
        ...devices['Pixel 7'],
        ...(userAgent && { userAgent }),
      });
      const page = await contexto.newPage();
      await abrir(page, '/muestra/con-barra');
      await abrirElMenu(page);
      await entrada(page).click();
      const ventana = page.getByRole('dialog', { name: 'Instalar en el celular' });
      await expect(ventana).toContainText(paso);
      expect(await problemasDeAccesibilidad(page)).toEqual([]);
      await ventana.getByRole('button', { name: 'Cerrar la ventana' }).click();
      await expect(ventana).toBeHidden();
      await contexto.close();
    });
  }

  test('si el navegador la puede instalar, se lo pide, y después no aparece más', async ({
    page,
  }) => {
    await abrir(page, '/muestra/con-barra');
    await page.evaluate(() => {
      const aviso = Object.assign(new Event('beforeinstallprompt'), {
        prompt: async () => void (document.title = 'Se pidió instalar'),
      });
      window.dispatchEvent(aviso);
    });
    await abrirElMenu(page);
    await entrada(page).click();
    await expect(page).toHaveTitle('Se pidió instalar');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await page.evaluate(() => window.dispatchEvent(new Event('appinstalled')));
    await abrirElMenu(page);
    await expect(page.getByRole('menuitem', { name: 'Modo oscuro' })).toBeVisible();
    await expect(entrada(page)).toHaveCount(0);
  });

  test('si el navegador rechaza el pedido, muestra los pasos en el mismo toque', async ({
    page,
  }) => {
    const errores: string[] = [];
    page.on('pageerror', (error) => errores.push(error.message));
    await abrir(page, '/muestra/con-barra');
    const sinCartelPropio = await page.evaluate(() => {
      const aviso = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
        prompt: () => Promise.reject(new Error('El aviso ya no sirve')),
      });
      window.dispatchEvent(aviso);
      return aviso.defaultPrevented;
    });
    expect(sinCartelPropio).toBe(true);
    await abrirElMenu(page);
    await entrada(page).click();
    await expect(page.getByRole('dialog', { name: 'Instalar en el celular' })).toBeVisible();
    expect(errores).toEqual([]);
  });

  test('en la aplicación ya instalada no aparece', async ({ page }) => {
    await page.addInitScript(() => {
      const original = window.matchMedia.bind(window);
      window.matchMedia = (consulta) =>
        original(consulta.includes('standalone') ? 'all' : consulta);
    });
    await abrir(page, '/muestra/con-barra');
    await abrirElMenu(page);
    await expect(page.getByRole('menuitem', { name: 'Modo oscuro' })).toBeVisible();
    await expect(entrada(page)).toHaveCount(0);
  });
});

test('al tocar el lugar se ven sus datos y sus tres botones', async ({ page }) => {
  await abrir(page, '/muestra/con-barra');
  const tarjeta = page.locator('header').getByRole('button', { name: /Planta Norte/ });
  await tarjeta.click();
  const ventana = page.getByRole('dialog', { name: 'Empresa Ejemplo SA' });
  await expect(ventana).toContainText('30-00000000-0');
  await expect(ventana).toContainText('Calle Falsa 123');
  await expect(ventana.getByRole('button')).toHaveText([
    '',
    'Editar',
    'Ver empresa',
    'Cambiar de lugar',
  ]);
  await expect(ventana).toBeInViewport({ ratio: 0.99 });
  expect(await problemasDeAccesibilidad(page)).toEqual([]);
  await ventana.getByRole('button', { name: 'Ver empresa' }).click();
  await expect(ventana).toBeHidden();
  await expect(tarjeta).toBeFocused();
});

test('al pasar de página cambia solo la lista, sin volver arriba', async ({ page, isMobile }) => {
  await abrir(page, '/muestra/con-barra');
  const paginas = page.getByRole('navigation', { name: 'Páginas de los documentos' });
  const bajado = () =>
    page
      .locator('main')
      .evaluate(
        (uno, celular) => (celular ? window.scrollY : uno.parentElement!.scrollTop),
        isMobile,
      );
  await page.getByLabel('Un campo para escribir').fill('a medio escribir');
  await paginas.scrollIntoViewIfNeeded();
  const antes = await bajado();
  expect(antes).toBeGreaterThan(400);
  await paginas.getByRole('link', { name: 'Siguiente' }).click();
  await expect(paginas).toContainText('26 a 50 de 143');
  // El alto de los renglones puede variar un poco de una página a otra.
  expect(Math.abs((await bajado()) - antes)).toBeLessThan(120);
  await expect(page.getByLabel('Un campo para escribir')).toHaveValue('a medio escribir');
});

test('la cuenta del paginador empieza donde el texto de la tabla', async ({ page }) => {
  await abrir(page, '/muestra/con-barra');
  const [cuenta, celda] = await page.evaluate(() =>
    ['nav[aria-label^="Páginas"] small', 'main td'].map((donde) => {
      const texto = document.createRange();
      texto.selectNodeContents(document.querySelector(donde)!);
      return texto.getBoundingClientRect().left;
    }),
  );
  expect(Math.abs(cuenta! - celda!)).toBeLessThan(1);
});

test('desde el paginador se va a la primera y a la última, si no son las de al lado', async ({
  page,
}) => {
  const paginas = page.getByRole('navigation', { name: 'Páginas de los documentos' });
  const primera = paginas.getByRole('link', { name: 'Primera página' });
  const ultima = paginas.getByRole('link', { name: 'Última página' });
  for (const [pagina, atras, adelante] of [
    [1, 0, 1],
    [2, 0, 1],
    [3, 1, 1],
    [5, 1, 0],
    [6, 1, 0],
  ]) {
    await abrir(page, `/muestra/con-barra?pagina=${pagina}`);
    await expect(primera, `${pagina}`).toHaveCount(atras!);
    await expect(ultima, `${pagina}`).toHaveCount(adelante!);
  }
  await primera.click();
  await expect(paginas).toContainText('1 a 25 de 143');
  await ultima.click();
  await expect(paginas).toContainText('126 a 143 de 143');
});

test('en un celular angosto, el paginador entra en un renglón', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Es del celular.');
  await page.setViewportSize({ width: 320, height: 640 });
  await abrir(page, '/muestra/con-barra?pagina=3');
  const altos = await page
    .getByRole('navigation', { name: 'Páginas de los documentos' })
    .getByRole('link')
    .evaluateAll((todos) => todos.map((uno) => uno.getBoundingClientRect().top));
  expect(altos).toHaveLength(4);
  expect(new Set(altos).size).toBe(1);
});

test('el paginador lleva de una página a otra, y al volver atrás se vuelve a la misma', async ({
  page,
  isMobile,
}) => {
  await abrir(page, '/muestra/con-barra');
  const paginas = page.getByRole('navigation', { name: 'Páginas de los documentos' });
  await expect(paginas).toContainText('1 a 25 de 143');
  await expect(paginas.getByRole('link', { name: 'Anterior' })).toHaveCount(0);
  await paginas.getByRole('link', { name: 'Siguiente' }).click();
  await expect(paginas).toContainText('26 a 50 de 143');
  await expect(page.getByText('Medición de ejemplo 26')).toBeVisible();
  if (isMobile) {
    await expect(paginas.getByText('Página 2 de 6')).toBeVisible();
  } else {
    await expect(paginas.locator('[aria-current=page]')).toHaveText('2');
    await paginas.getByRole('link', { name: 'Página 6', exact: true }).click();
    await expect(paginas).toContainText('126 a 143 de 143');
    await expect(paginas.getByRole('link', { name: 'Siguiente' })).toHaveCount(0);
    await page.goBack();
    await expect(paginas).toContainText('26 a 50 de 143');
  }
  await page.goBack();
  await expect(paginas).toContainText('1 a 25 de 143');
});

test.describe('en la computadora se mueve solo el contenido', () => {
  test.skip(({ isMobile }) => isMobile, 'En el celular se mueve la página.');

  const bajado = (page: Page) =>
    page.locator('main').evaluate((uno) => uno.parentElement!.scrollTop);

  test('al volver queda donde estaba, y al ir a otra pantalla arranca arriba', async ({ page }) => {
    await abrir(page, '/muestra/con-barra');
    await page.locator('main').evaluate((uno) => uno.parentElement!.scrollTo(0, 400));
    expect(await bajado(page)).toBe(400);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    await barra(page).getByRole('link', { name: 'Visitas' }).click();
    await expect(page).toHaveURL(/seccion=visitas/);
    await expect.poll(() => bajado(page)).toBe(0);
    await page.goBack();
    await expect(page).not.toHaveURL(/seccion/);
    await expect.poll(() => bajado(page)).toBe(400);
  });

  test('hay una sola barra de desplazamiento', async ({ page }) => {
    for (const parte of ['piezas', 'con-barra', 'sin-barra', 'estados']) {
      await abrir(page, `/muestra/${parte}`);
      const sobra = await page.evaluate(
        () => document.documentElement.scrollHeight - window.innerHeight,
      );
      expect(sobra, parte).toBeLessThanOrEqual(0);
    }
  });

  test('sin tocar nada antes, el teclado la mueve', async ({ page }) => {
    await abrir(page, '/muestra/con-barra');
    for (const tecla of ['PageDown', 'End', 'Space', 'ArrowDown']) {
      await page.keyboard.press(tecla);
      await expect.poll(() => bajado(page), tecla).toBeGreaterThan(0);
      await page.keyboard.press('Home');
      await expect.poll(() => bajado(page)).toBe(0);
    }
  });

  test('el lugar empieza donde el contenido, y la línea de la barra sigue hasta arriba', async ({
    page,
  }) => {
    await abrir(page, '/muestra/con-barra');
    for (const width of [900, 1366, 1920, 2560, 2561]) {
      await page.setViewportSize({ width, height: 800 });
      // La última, con la barra contraída.
      if (width === 2561) await page.getByRole('button', { name: 'Contraer la barra' }).click();
      const [recuadro, titulo, marca, columna, tabla, final] = await page.evaluate(() => {
        const cual = [...document.querySelectorAll('header button')].find((uno) =>
          uno.getAttribute('title')?.includes('Planta Norte'),
        )!;
        const caja = (uno: Element) => uno.getBoundingClientRect();
        return [
          caja(cual).left,
          caja(document.querySelector('h1')!).left,
          caja(document.querySelector('header a')!.parentElement!).right,
          // La de la computadora y la de la tableta están las dos, y se ve una.
          Math.max(
            ...[...document.querySelectorAll('nav[aria-label="Secciones del lugar"]')].map(
              (una) => caja(una.parentElement!).right,
            ),
          ),
          caja(document.querySelector('main [role=region]')!).right,
          caja(document.querySelector('main')!).right,
        ];
      });
      expect(Math.abs(recuadro! - titulo!), `${width}`).toBeLessThan(1);
      expect(marca, `${width}`).toBe(columna);
      // El contenido llega hasta el otro margen.
      expect(final! - tabla!, `${width}`).toBe(24);
    }
  });

  test('al imprimir sale todo', async ({ page }) => {
    await abrir(page, '/muestra/con-barra');
    await page.emulateMedia({ media: 'print' });
    const [pagina, contenido] = await page.evaluate(() => [
      document.documentElement.scrollHeight,
      document.querySelector('main')!.scrollHeight,
    ]);
    expect(pagina).toBeGreaterThanOrEqual(contenido!);
  });
});

test('el logo del pie abre el código en otra pestaña', async ({ page }) => {
  await abrir(page, '/muestra/sin-barra');
  const logo = page.locator('footer').getByRole('link', { name: /GitHub/ });
  await expect(logo).toHaveAttribute('href', 'https://github.com/diegodefrancesco/legajohys');
  await expect(logo).toHaveAttribute('target', '_blank');
  await abrir(page, '/muestra/sin-encabezado');
  await expect(page.locator('footer a')).toHaveCount(0);
  // Esta pantalla sigue en claro, y su logo también.
  await page.evaluate(() => (document.documentElement.dataset.modo = 'oscuro'));
  await expect(page.locator('footer img').first()).toBeVisible();
  await expect(page.locator('footer img').last()).toBeHidden();
});

test('de cada parte se vuelve al inicio sin los botones del navegador', async ({ page }) => {
  for (const parte of PARTES) {
    await abrir(page, `/muestra/${parte}`);
    await page.getByRole('link', { name: 'Volver al índice de la muestra' }).click();
    await expect(page).toHaveURL(/\/muestra$/);
    await page.getByRole('link', { name: /, ir al inicio$/ }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Inicio');
  }
});

test('el marco sin barra no tiene barra, ni lugar, ni engranaje', async ({ page, isMobile }) => {
  await abrir(page, '/muestra/sin-barra');
  await expect(barra(page)).toHaveCount(0);
  expect(await nombres(page, 'header')).toEqual([
    'Consultora Ejemplo, ir al inicio',
    'Buscar',
    ...(isMobile
      ? ['Tu usuario, DF, hay pendientes']
      : ['Agenda general: 12', 'Avisos: 99+', 'Tu usuario, DF']),
  ]);
  await expect(page.locator('footer')).toHaveText(`${CONSULTORA}${VERSION}`);
});

test('el marco sin encabezado sigue en claro, y su pie no dice la versión', async ({ page }) => {
  const respuesta = await abrir(page, '/muestra/sin-encabezado');
  expect(await respuesta!.text()).not.toContain(VERSION);
  await expect(page.locator('header')).toHaveCount(0);
  await expect(page.locator('footer')).toHaveText(`${CONSULTORA}Hecho con LegajoHYS`);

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
