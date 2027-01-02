import { expect, type Page, test } from '@playwright/test';
import { abrir, direccion, PARTES } from './ayudas';

const PAGINAS = {
  'la de inicio': '/',
  'la del ingreso': '/ingresar?volver=/muestra',
  'la de muestra': '/muestra/con-barra',
  'la del registro': '/registro-de-actividad',
  'la que no existe': '/cualquier-cosa',
  'la que falla': '/muestra/estados?falla=servidor',
};

const AJENO = 'https://otro-sitio.example/ajeno.js';

/** Anota lo que frena el navegador, desde antes de que arranque la página. */
async function anotarFrenos(page: Page): Promise<() => Promise<string[]>> {
  await page.addInitScript(() => {
    const frenos: string[] = [];
    Object.assign(window, { frenos });
    document.addEventListener('securitypolicyviolation', (freno) => {
      frenos.push(`${freno.effectiveDirective} ${freno.blockedURI} ${freno.sourceFile}`);
    });
  });
  return () => page.evaluate(() => (window as unknown as { frenos: string[] }).frenos);
}

for (const [cual, ruta] of Object.entries(PAGINAS)) {
  test(`en ${cual}, un programa ajeno no corre`, async ({ page }) => {
    const frenos = await anotarFrenos(page);
    let pedidoAjeno = false;
    await page.route(AJENO, (pedido) => {
      pedidoAjeno = true;
      return pedido.fulfill({ contentType: 'text/javascript', body: 'window.corrio = "ajeno"' });
    });
    // Como si alguien hubiera logrado meterlos en lo que manda el servidor.
    await page.route(direccion(ruta), async (pedido) => {
      const respuesta = await pedido.fetch();
      const cuerpo = (await respuesta.text()).replace(
        '</head>',
        `<script>window.corrio = "suelto"</script>
         <script nonce="inventado">window.corrio = "con un permiso inventado"</script>
         <script src="${AJENO}"></script></head>`,
      );
      expect(cuerpo).toContain(AJENO);
      await pedido.fulfill({ response: respuesta, body: cuerpo });
    });
    await abrir(page, ruta);
    await page.evaluate(() => {
      const lugar = document.createElement('div');
      lugar.innerHTML = '<img src="data:," onerror="window.corrio = \'imagen rota\'">';
      document.body.append(lugar);
    });
    await page.waitForTimeout(300);

    expect(await page.evaluate(() => (window as { corrio?: string }).corrio)).toBeUndefined();
    expect(pedidoAjeno).toBe(false);
    expect((await frenos()).length).toBeGreaterThanOrEqual(4);
  });

  test(`${cual} lleva todas las protecciones, con un permiso nuevo en cada visita`, async ({
    request,
  }) => {
    const permisos = [];
    for (let i = 0; i < 2; i += 1) {
      const respuesta = await request.get(direccion(ruta));
      const encabezados = respuesta.headers();
      expect(encabezados).toMatchObject({
        'x-content-type-options': 'nosniff',
        'referrer-policy': 'same-origin',
        'x-robots-tag': 'noindex, nofollow',
      });
      expect(encabezados['content-security-policy']).not.toMatch(/unsafe|https?:|\*/);
      const permiso = /'nonce-([^']+)'/.exec(encabezados['content-security-policy']!)![1]!;
      const programas = (await respuesta.text()).match(/<script[^>]*>/gi)!;
      expect(programas.length).toBeGreaterThan(0);
      for (const programa of programas) expect(programa).toContain(`nonce="${permiso}"`);
      permisos.push(permiso);
    }
    expect(permisos[0]).not.toBe(permisos[1]);
  });
}

test('los archivos sueltos también les piden a los buscadores que no los muestren', async ({
  request,
}) => {
  for (const ruta of ['/icon.svg', '/apple-icon.png', '/icono-512.png', '/manifest.webmanifest']) {
    const respuesta = await request.get(direccion(ruta));
    expect(respuesta.status(), ruta).toBe(200);
    expect(respuesta.headers()['x-robots-tag'], ruta).toBe('noindex, nofollow');
  }
});

test('otro sitio no puede mostrar LegajoHYS adentro de una página suya', async ({ page }) => {
  // Otro puerto ya es otro sitio, y así el navegador no lo frena por ningún otro motivo.
  const otroSitio = direccion('/ajena', 'faltanCambios');
  await page.route(otroSitio, (pedido) =>
    pedido.fulfill({
      contentType: 'text/html',
      body: `<iframe src="${direccion('/')}"></iframe>`,
    }),
  );
  const adentro = page.frameLocator('iframe').getByText('Todavía no hay empresas');
  await page.goto(otroSitio, { waitUntil: 'networkidle' });
  await expect(adentro).toHaveCount(0);

  // Y es por el límite: sin él, sí se vería.
  await page.route(direccion('/'), async (pedido) => {
    const respuesta = await pedido.fetch();
    const headers = respuesta.headers();
    delete headers['content-security-policy'];
    await pedido.fulfill({ response: respuesta, headers });
  });
  await page.goto(otroSitio, { waitUntil: 'networkidle' });
  await expect(adentro.first()).toBeVisible();
});

test('recorrer toda la muestra no provoca ningún freno propio', async ({ page, isMobile }) => {
  test.setTimeout(60_000);
  const frenos = await anotarFrenos(page);
  const enLaConsola: string[] = [];
  page.on('console', (mensaje) => {
    if (/Content Security Policy|hydrat/i.test(mensaje.text())) enLaConsola.push(mensaje.text());
  });
  page.on('pageerror', (error) => enLaConsola.push(error.message));

  for (const ruta of ['/', '/muestra', '/x', ...PARTES.map((parte) => `/muestra/${parte}`)]) {
    await abrir(page, ruta);
    expect(await frenos(), ruta).toEqual([]);
  }
  await page.getByRole('button', { name: 'Mostrar varios avisos' }).click();
  await page.getByRole('button', { name: 'Borrar un documento' }).click();
  await page.getByRole('button', { name: 'Borrar documento' }).click();
  await page.getByRole('button', { name: 'Reponer el ejemplo borrado' }).click();
  await page.getByRole('radio', { name: 'Oscuro' }).check();
  expect(await frenos()).toEqual([]);

  await abrir(page, '/muestra/con-barra?con=logo');
  await page
    .getByRole('button', { name: isMobile ? 'Abrir la barra' : 'Contraer la barra' })
    .click();
  await page.getByRole('link', { name: 'Visitas' }).click();
  await expect(page).toHaveURL(/visitas/);
  expect(await frenos()).toEqual([]);
  expect(enLaConsola).toEqual([]);
});
