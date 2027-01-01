import { chromium, expect, type Page, test } from '@playwright/test';
import {
  abrir,
  PARTES,
  problemasDeAccesibilidad,
  seLeeSinMoverDeCostado,
  SIN_USUARIO,
} from './ayudas';
import { sinLaSesion } from './sesiones';

// No dependen una de otra.
test.describe.configure({ mode: 'parallel' });
// Cada prueba pone sus anchos, y alcanza con una vez. La que busca cortes corre también con el
// dedo: ahí lo que se toca es más grande, y ocupa más lugar.
test.beforeEach(({ isMobile }, { title }) => {
  test.skip(isMobile && !title.includes('se corta'), 'Alcanza con una vez.');
});

const ALTO = 800;
const ANCHOS = [320, 360, 768, 1024, 1920];
const PANTALLAS = [
  '/',
  '/muestra',
  '/x',
  '/registro-de-actividad',
  '/registro-de-actividad?desde=2026-12-13&hasta=2026-12-07',
  ...PARTES.map((parte) => `/muestra/${parte}`),
  '/muestra/con-barra?con=nombres-largos&pagina=3',
];

const ponerAncho = (page: Page, width: number) => page.setViewportSize({ width, height: ALTO });
const barra = (page: Page) => page.getByRole('navigation', { name: 'Secciones del lugar' });
const panel = (page: Page) => page.getByRole('dialog', { name: 'Secciones' });
const botonDeAbrir = (page: Page) =>
  page.locator('header').getByRole('button', { name: 'Abrir la barra' });
const anchoDe = async (que: ReturnType<Page['locator']>) => (await que.boundingBox())!.width;

/** Lo que queda fuera de la pantalla, y los textos que no entran en su lugar. */
function cortados(page: Page): Promise<string[]> {
  // El ancho que se pidió: si algo sobresale, un celular agranda la página para que entre.
  return page.evaluate((ancho) => {
    return [...document.querySelectorAll('body *')].flatMap((uno) => {
      if (!uno.checkVisibility() || uno.closest('.solo-para-escuchar, svg')) return [];
      // El punto de los pendientes sobresale a propósito de las iniciales.
      if (uno.matches('header [aria-label^="Tu usuario"]')) return [];
      // Una tabla que no entra se desliza en su recuadro. Las tarjetas del celular, no. Un nombre
      // largo termina en puntos.
      const recuadro = uno.closest('[role=region]');
      const tabla =
        recuadro && getComputedStyle(recuadro).overflowX === 'auto' ? recuadro : undefined;
      if (tabla && tabla !== uno && tabla.scrollWidth > tabla.clientWidth) return [];
      const { left, right, width } = uno.getBoundingClientRect();
      const estilo = getComputedStyle(uno);
      const afuera = width > 0 && (left < -0.5 || right > ancho + 0.5);
      const noEntra =
        uno !== tabla &&
        estilo.display !== 'inline' &&
        estilo.textOverflow !== 'ellipsis' &&
        uno.scrollWidth > uno.clientWidth + 1;
      return afuera || noEntra
        ? [`${afuera ? 'afuera' : 'no entra'}: ${uno.outerHTML.slice(0, 120)}`]
        : [];
    });
  }, page.viewportSize()!.width);
}

for (const [pantalla, instalacion] of [
  ...PANTALLAS.map((una) => [una, 'alDia'] as const),
  ...SIN_USUARIO,
]) {
  test(`en ningún tamaño se corta nada en ${pantalla}, en ${instalacion}`, async ({ page }) => {
    await abrir(page, pantalla, instalacion);
    for (const ancho of ANCHOS) {
      await ponerAncho(page, ancho);
      await seLeeSinMoverDeCostado(page);
      expect(await cortados(page), `${ancho}`).toEqual([]);
    }
  });
}

test('sin encabezado, el contenido va en un recuadro al medio, y en el celular a todo el ancho', async ({
  page,
}) => {
  for (const [pantalla, instalacion] of [...SIN_USUARIO, ['/x', 'alDia'] as const]) {
    await abrir(page, pantalla, instalacion);
    for (const ancho of ANCHOS) {
      await ponerAncho(page, ancho);
      const cual = `${pantalla} en ${ancho}`;
      const afuera = (await page.locator('main').boundingBox())!;
      const recuadro = (await page.locator('main > div').boundingBox())!;
      const borde = await page
        .locator('main > div')
        .evaluate((uno) => getComputedStyle(uno).borderTopWidth);
      const izquierda = recuadro.x - afuera.x;
      const arriba = recuadro.y - afuera.y;
      if (ancho < 768) {
        expect(borde, cual).toBe('0px');
        expect([izquierda, arriba], cual).toEqual([16, 16]);
      } else {
        expect(borde, cual).toBe('1px');
        const derecha = afuera.width - recuadro.width - izquierda;
        const abajo = afuera.height - recuadro.height - arriba;
        expect(Math.abs(izquierda - derecha), cual).toBeLessThanOrEqual(1);
        expect(Math.abs(arriba - abajo), cual).toBeLessThanOrEqual(1);
      }
    }
  }
});

test('lo que se corta adentro de una tarjeta también se encuentra', async ({ page }) => {
  await ponerAncho(page, 360);
  await abrir(page, '/muestra/piezas');
  expect(await cortados(page)).toEqual([]);
  // Se pasa de su lugar, pero no del borde de la pantalla.
  await page
    .locator('tbody tr:visible td')
    .first()
    .evaluate((celda) => {
      const largo = document.createElement('div');
      largo.append('Unapalabramuylarga');
      largo.style.cssText = 'white-space: nowrap; overflow: hidden; width: 50px';
      celda.append(largo);
    });
  expect(await cortados(page)).toEqual([expect.stringContaining('no entra')]);
});

for (const ancho of [768, 1023]) {
  test(`en la tableta, la barra son los íconos y se abre por encima, a ${ancho}`, async ({
    page,
  }) => {
    await ponerAncho(page, ancho);
    const respuesta = await abrir(page, '/muestra/con-barra');
    // Aunque en la computadora haya quedado expandida.
    expect(await respuesta!.text()).toContain('data-barra="expandida"');
    expect(await anchoDe(barra(page))).toBeLessThan(61);
    await expect(page.locator('header').getByRole('button')).toHaveCount(6);
    for (const nombre of ['Abrir la barra', /^Buscar/, /^Agenda general: 12/, /^Avisos/]) {
      await expect(page.locator('header').getByRole('button', { name: nombre })).toBeInViewport({
        ratio: 1,
      });
    }
    await expect(page.locator('header').getByRole('link', { name: /inicio/ })).toBeHidden();
    expect(await problemasDeAccesibilidad(page)).toEqual([]);

    const contenido = () => page.locator('main').boundingBox();
    const antes = await contenido();
    const abrirla = async () => {
      await botonDeAbrir(page).click();
      await expect.poll(async () => (await panel(page).boundingBox())?.x).toBe(0);
    };
    await abrirla();
    expect(await panel(page).boundingBox()).toMatchObject({ x: 0, y: 64, width: 320 });
    expect(await contenido()).toEqual(antes);
    expect(await problemasDeAccesibilidad(page)).toEqual([]);

    // Se cierra al elegir, al tocar afuera y con su cruz.
    await panel(page).getByRole('link', { name: 'Visitas' }).click();
    await expect(panel(page)).toBeHidden();
    await expect(page).toHaveURL(/seccion=visitas/);
    await expect(barra(page).locator('[aria-current]')).toHaveText('Visitas');
    await abrirla();
    await page.mouse.click(ancho - 40, 500);
    await expect(panel(page)).toBeHidden();
    await abrirla();
    await panel(page).getByRole('button', { name: 'Cerrar la barra' }).click();
    await expect(panel(page)).toBeHidden();

    // No se recuerda abierta, ni cambia lo que se eligió en la computadora.
    await abrirla();
    await page.reload({ waitUntil: 'networkidle' });
    await expect(panel(page)).toBeHidden();
    expect(sinLaSesion(await page.context().cookies())).toEqual([]);
  });
}

test('en la tableta, sin barra, se ve el logo y los avisos no van en el menú', async ({ page }) => {
  await ponerAncho(page, 768);
  await abrir(page, '/muestra/sin-barra?con=logo');
  await expect(page.locator('header img')).toBeInViewport({ ratio: 1 });
  await page.getByRole('button', { name: 'Tu usuario, DF' }).click();
  await expect(page.getByRole('menuitem').first()).toHaveText('Mi perfil');
});

test('al cambiar el ancho de la ventana, cada tamaño muestra lo suyo', async ({ page }) => {
  await ponerAncho(page, 1024);
  await abrir(page, '/muestra/con-barra');
  const contraer = page.getByRole('button', { name: 'Contraer la barra' });
  await expect(contraer).toBeVisible();
  await expect(botonDeAbrir(page)).toBeHidden();
  expect(await anchoDe(barra(page))).toBeGreaterThan(300);

  // Con el panel abierto, al llegar a la computadora se cierra: ya está la columna.
  await ponerAncho(page, 1023);
  await expect(contraer).toBeHidden();
  await botonDeAbrir(page).click();
  await expect(panel(page)).toBeVisible();
  await ponerAncho(page, 1024);
  await expect(panel(page)).toBeHidden();
  await expect(contraer).toBeVisible();

  // Del celular, con la línea del lugar escondida, a la tableta: la barra empieza bien.
  await ponerAncho(page, 767);
  await expect(barra(page)).toBeHidden();
  await page.mouse.move(300, 400);
  await page.mouse.wheel(0, 500);
  await expect(page.locator('[data-lugar-escondido]')).toHaveCount(1);
  await ponerAncho(page, 800);
  await botonDeAbrir(page).click();
  await expect.poll(async () => (await panel(page).boundingBox())?.y).toBe(64);
});

test('al girar el aparato con la barra abierta, el encabezado sigue a la vista', async ({
  page,
}) => {
  await ponerAncho(page, 700);
  await abrir(page, '/muestra/con-barra');
  const escondida = page.locator('[data-lugar-escondido]');
  await page.mouse.move(300, 400);
  await page.mouse.wheel(0, 500);
  await expect(escondida).toHaveCount(1);
  // En su lugar, y no por su nombre: así la página no se mueve al tocarlo.
  await page.mouse.click(26, 32);
  await expect(panel(page)).toBeVisible();
  await expect(escondida).toHaveCount(1);
  const desde = async () => (await panel(page).boundingBox())?.y;

  await ponerAncho(page, 900);
  await expect.poll(desde).toBe(64);
  await page.keyboard.press('Escape');
  await expect(panel(page)).toBeHidden();
  await botonDeAbrir(page).click();
  await expect.poll(desde).toBe(64);
  await page.keyboard.press('Escape');

  // De vuelta parado, arriba de todo, la línea del lugar se ve.
  await ponerAncho(page, 700);
  await expect(escondida).toHaveCount(0);
});

/** Cuántos campos hay en el primer renglón. */
function porRenglon(page: Page, campos: string): Promise<number> {
  return page.locator(campos).evaluateAll((todos) => {
    const alturas = todos.map((uno) => Math.round(uno.getBoundingClientRect().top));
    return alturas.filter((una) => una === alturas[0]).length;
  });
}

test('los filtros van de a uno, de a dos o de a cuatro, según el lugar que haya', async ({
  page,
}) => {
  const filtros = 'form[aria-label^="Filtros"] :is(input, select)';
  await abrir(page, '/registro-de-actividad');
  for (const [ancho, cuantos] of [
    [360, 1],
    [767, 1],
    [768, 2],
    [1023, 2],
    [1024, 4],
    [1920, 4],
  ] as const) {
    await ponerAncho(page, ancho);
    expect(await porRenglon(page, filtros), `${ancho}`).toBe(cuantos);
  }

  // Con la barra expandida queda menos lugar.
  await ponerAncho(page, 1024);
  await abrir(page, '/muestra/con-barra');
  expect(await porRenglon(page, filtros)).toBe(2);
  await page.getByRole('button', { name: 'Contraer la barra' }).click();
  await expect.poll(() => porRenglon(page, filtros)).toBe(4);
});

test('un formulario va de a uno en el celular, y de a dos en los otros tamaños', async ({
  page,
}) => {
  await abrir(page, '/muestra/estados');
  for (const [ancho, cuantos] of [
    [360, 1],
    [768, 2],
    [1024, 2],
    [1920, 2],
  ] as const) {
    await ponerAncho(page, ancho);
    expect(await porRenglon(page, 'form input'), `${ancho}`).toBe(cuantos);
  }
});

test('adentro de una ventana, los campos van de a uno, también en la computadora', async ({
  page,
}) => {
  await ponerAncho(page, 1920);
  await abrir(page, '/muestra/piezas');
  await page.getByRole('button', { name: 'Sumar un sector' }).click();
  await expect(page.getByRole('dialog').getByRole('textbox')).toHaveCount(2);
  expect(await porRenglon(page, '[role=dialog] input')).toBe(1);
});

test('en el celular, cada fila es una tarjeta con el nombre de cada dato', async ({ page }) => {
  await ponerAncho(page, 360);
  await abrir(page, '/muestra/piezas');
  const tabla = page.getByRole('table').filter({ hasText: 'Medición de ruido' });
  const filas = tabla.getByRole('row');
  await expect(filas).toHaveCount(3);
  await expect(tabla.locator('thead')).toBeHidden();
  const datos = (fila: number) =>
    filas
      .nth(fila)
      .locator('td:visible')
      .evaluateAll((todos) =>
        todos.map((uno) => {
          const [nombre, dato] = [...uno.children].map((parte) => parte.getBoundingClientRect());
          return { texto: uno.textContent, alLado: dato!.left >= nombre!.right };
        }),
      );
  expect(await datos(0)).toEqual(
    [
      'DocumentoMedición de ruido',
      'EmpresaEmpresa Ejemplo SA',
      'LugarPlanta Norte',
      'SectorDepósito de materias primas',
      'Fecha10/08/2026',
      'Vence10/08/2027',
      'ResponsableMarta Ejemplo',
      'DetalleCon una observación',
      'EstadoVigente',
    ].map((texto) => ({ texto, alLado: true })),
  );
  // A la segunda le falta el detalle.
  expect(await datos(1)).toHaveLength(8);
  const [una, otra] = [await filas.nth(0).boundingBox(), await filas.nth(1).boundingBox()];
  expect(otra!.y).toBeGreaterThan(una!.y + una!.height);

  // En la tableta es una tabla, con todas sus columnas.
  await ponerAncho(page, 768);
  await expect(tabla.getByRole('columnheader')).toHaveCount(9);
  expect(await datos(1)).toHaveLength(9);
  expect(await tabla.getByRole('cell').first().innerText()).toBe('Medición de ruido');
});

test('en el celular, una tarjeta del registro se abre tocando cualquier parte', async ({
  page,
}) => {
  await ponerAncho(page, 360);
  await abrir(page, '/registro-de-actividad');
  // Si lo que pasó ocupa varios renglones, su nombre queda a la altura del primero.
  const larga = page.locator('tbody tr').filter({ hasText: 'con una contraseña equivocada' });
  const [nombre, dato] = await larga
    .first()
    .locator('td')
    .nth(1)
    .evaluate((celda) =>
      [...celda.children].map((uno) => {
        const texto = document.createRange();
        texto.selectNodeContents(uno.querySelector('button') ?? uno);
        return texto.getBoundingClientRect();
      }),
    );
  expect(dato!.height).toBeGreaterThan(40);
  expect(nombre!.top - dato!.top).toBeLessThan(8);
  await page.getByText('Cuándo', { exact: true }).nth(2).click();
  await expect(page.getByRole('dialog')).toBeVisible();
});

test('una fila que se abre lo avisa con una flecha, y su texto no parece un enlace', async ({
  page,
}) => {
  await abrir(page, '/registro-de-actividad');
  for (const ancho of [320, 360, 768, 1280]) {
    await ponerAncho(page, ancho);
    const filas = await page.locator('tbody tr').evaluateAll((todas) =>
      todas.map((fila) => {
        const [flecha, ...otra] = [...fila.querySelectorAll('.lucide-chevron-right')];
        const caja = flecha!.getBoundingClientRect();
        const entera = fila.getBoundingClientRect();
        const textos = [...fila.querySelectorAll('td > div')]
          .filter((uno) => uno.checkVisibility())
          .map((uno) => uno.getBoundingClientRect().right);
        const boton = getComputedStyle(fila.querySelector('button')!);
        return {
          unaSola: otra.length === 0 && caja.width > 0,
          adentro: caja.right < entera.right && caja.right < window.innerWidth,
          alMedio: Math.abs(caja.top + caja.height / 2 - entera.top - entera.height / 2) < 2,
          sinTaparNada: Math.max(...textos) <= caja.left,
          comoTexto: boton.color === getComputedStyle(fila).color,
        };
      }),
    );
    expect(filas).toHaveLength(25);
    for (const fila of filas) {
      expect(fila, `${ancho}`).toEqual({
        unaSola: true,
        adentro: true,
        alMedio: true,
        sinTaparNada: true,
        comoTexto: true,
      });
    }
  }
});

test('un texto largo no pasa de 75 letras por renglón', async ({ page }) => {
  await ponerAncho(page, 1920);
  await abrir(page, '/muestra/piezas');
  const renglones = await page.getByText(/^Un texto largo no ocupa/).evaluate((parrafo) => {
    const texto = parrafo.firstChild!;
    const cuantas = new Map<number, number>();
    for (let i = 0; i < texto.textContent!.length; i += 1) {
      const letra = document.createRange();
      letra.setStart(texto, i);
      letra.setEnd(texto, i + 1);
      const { top } = letra.getBoundingClientRect();
      cuantas.set(top, (cuantas.get(top) ?? 0) + 1);
    }
    return [...cuantas.values()];
  });
  expect(renglones.length).toBeGreaterThan(2);
  expect(Math.max(...renglones)).toBeLessThanOrEqual(75);
  expect(Math.max(...renglones)).toBeGreaterThan(60);
});

test('quien agranda la letra de su navegador pasa antes al tamaño de abajo', async () => {
  const navegador = await chromium.launch({ args: ['--blink-settings=defaultFontSize=24'] });
  const page = await navegador.newPage();
  for (const [ancho, celular] of [
    [1280, false],
    [1024, true],
  ] as const) {
    await ponerAncho(page, ancho);
    await abrir(page, '/muestra/con-barra');
    await expect(botonDeAbrir(page)).toBeVisible();
    await expect(barra(page)).toBeVisible({ visible: !celular });
    await seLeeSinMoverDeCostado(page);
    expect(await cortados(page), `${ancho}`).toEqual([]);
  }
  await navegador.close();
});
