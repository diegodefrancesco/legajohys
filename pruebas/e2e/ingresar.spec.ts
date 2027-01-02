import { expect, type Page, test } from '@playwright/test';
import { abrir, direccion, franja, problemasDeAccesibilidad } from './ayudas';
import { CONTRASENA } from './instalaciones';
import { ADENTRO, desdeOtraConexion } from './sesiones';

test.use({ storageState: ADENTRO.nadie });
test.beforeEach(({ page }) => desdeOtraConexion(page));

const titulo = (page: Page) => page.getByRole('heading', { level: 1 });
const correo = (page: Page) => page.getByLabel('Correo');
const contrasena = (page: Page) => page.getByLabel('Contraseña', { exact: true });
const boton = (page: Page) => page.getByRole('button', { name: 'Ingresar' });

async function ingresar(page: Page, quien = 'marta@ejemplo.com', con = CONTRASENA) {
  await correo(page).fill(quien);
  await contrasena(page).fill(con);
  await boton(page).click();
}

async function cerrarSesion(page: Page) {
  await page.getByRole('button', { name: /^Tu usuario/ }).click();
  await page.getByRole('menuitem', { name: 'Cerrar sesión' }).click();
  await expect(titulo(page)).toHaveText('Ingresar');
}

test('se entra, y al cerrar la sesión «atrás» no muestra nada de adentro', async ({
  page,
  context,
}) => {
  await abrir(page, '/', 'ingreso');
  await expect(page).toHaveURL(direccion('/ingresar', 'ingreso'));
  await page.getByLabel('No cerrar sesión').check();
  await ingresar(page, ' Marta@Ejemplo.com ');
  await expect(titulo(page)).toHaveText('Inicio');
  await expect(page.getByRole('button', { name: 'Tu usuario, ME' })).toBeVisible();

  const [cookie] = await context.cookies();
  expect(cookie).toMatchObject({ httpOnly: true, sameSite: 'Lax', path: '/' });
  const dias = (cookie!.expires - Date.now() / 1000) / (24 * 60 * 60);
  expect(dias).toBeGreaterThan(29.9);
  expect(dias).toBeLessThanOrEqual(30);

  await page.getByRole('button', { name: /^Tu usuario/ }).click();
  await page.getByRole('menuitem', { name: 'Registro de actividad' }).click();
  await expect(titulo(page)).toHaveText('Registro de actividad');
  await cerrarSesion(page);
  expect(await context.cookies()).toEqual([]);

  for (let i = 0; i < 2; i += 1) {
    await page.goBack({ waitUntil: 'networkidle' });
    await expect(titulo(page)).toHaveText('Ingresar');
    await expect(page.locator('body')).not.toContainText(/Marta|Registro de actividad/);
  }

  // Quien se haya guardado la cookie no entra.
  await context.addCookies([cookie!]);
  await abrir(page, '/', 'ingreso');
  await expect(titulo(page)).toHaveText('Ingresar');
});

test('después de ingresar se abre lo que se había pedido, y nunca otro sitio', async ({ page }) => {
  await abrir(page, '/registro-de-actividad?clase=acceso', 'ingreso');
  await ingresar(page);
  await expect(page).toHaveURL(direccion('/registro-de-actividad?clase=acceso', 'ingreso'));
  await expect(titulo(page)).toHaveText('Registro de actividad');

  // Con la sesión abierta, el ingreso lleva adentro.
  await abrir(page, '/ingresar', 'ingreso');
  await expect(titulo(page)).toHaveText('Inicio');
  await cerrarSesion(page);

  for (const afuera of ['https://otro.example', '//otro.example', '/\\otro.example']) {
    await abrir(page, `/ingresar?${new URLSearchParams({ volver: afuera })}`, 'ingreso');
    await ingresar(page);
    await expect(page).toHaveURL(direccion('/', 'ingreso'));
    await cerrarSesion(page);
  }
});

test('con un correo que no existe o una contraseña equivocada dice lo mismo', async ({ page }) => {
  const vistas = [];
  for (const quien of ['marta@ejemplo.com', 'nadie@ejemplo.com']) {
    await abrir(page, '/ingresar', 'ingreso');
    await ingresar(page, quien, 'otra cosa distinta');
    await expect(page.getByText('El correo o la contraseña no son correctos')).toBeVisible();
    await expect(correo(page)).toHaveValue(quien);
    vistas.push(await page.locator('main').innerText());
  }
  expect(vistas[0]).toBe(vistas[1]);
  expect(await problemasDeAccesibilidad(page)).toEqual([]);
});

test('lo que falta se dice al lado de su campo, y se va ahí', async ({ page }) => {
  await abrir(page, '/ingresar', 'ingreso');
  await boton(page).click();
  await expect(correo(page)).toHaveAccessibleDescription(/Escribí tu correo/);
  await expect(correo(page)).toBeFocused();
  await expect(contrasena(page)).toHaveAccessibleDescription(/Escribí tu contraseña/);
  await ingresar(page, 'marta', 'algo');
  await expect(correo(page)).toHaveAccessibleDescription(/no está bien escrito/);
  await expect(contrasena(page)).not.toHaveAttribute('aria-invalid');
});

test('la pantalla va en claro, con su pie, y un gestor la reconoce', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await abrir(page, '/ingresar', 'ingreso');
  const fondo = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await page.emulateMedia({ colorScheme: 'light' });
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe(fondo);
  await expect(page.getByLabel('No cerrar sesión')).not.toBeChecked();
  // Uno debajo del otro, en todos los tamaños.
  const arriba = (await correo(page).boundingBox())!;
  const abajo = (await contrasena(page).boundingBox())!;
  expect(abajo.x).toBe(arriba.x);
  expect(abajo.y).toBeGreaterThan(arriba.y + arriba.height);
  // Cerca de los dos, sin dejar de poder tocarse.
  const casilla = (await page.locator('label:has([name=queda])').boundingBox())!;
  const entrar = (await boton(page).boundingBox())!;
  expect(casilla.y).toBeGreaterThanOrEqual(abajo.y + abajo.height);
  expect(casilla.y + casilla.height).toBeLessThanOrEqual(entrar.y);
  expect(entrar.y - abajo.y - abajo.height).toBeLessThan(50);
  const logo = page.locator('main').getByRole('img', { name: 'LegajoHYS' });
  await expect(logo).toBeVisible();
  // Con menos de 140 píxeles, el nombre no se lee.
  expect((await logo.boundingBox())!.width).toBeGreaterThanOrEqual(140);
  await expect(page.locator('footer')).toHaveText(/Consultora Ejemplo.*Hecho con LegajoHYS/);
  await expect(page.locator('footer a')).toHaveCount(0);
  await expect(correo(page)).toHaveAttribute('autocomplete', 'username');
  await expect(correo(page)).toHaveAttribute('type', 'email');
  await expect(contrasena(page)).toHaveAttribute('autocomplete', 'current-password');
  // Aunque se envíe antes de que termine de cargar, la contraseña no va en la dirección.
  await expect(page.locator('form')).toHaveAttribute('method', 'post');
  expect(await problemasDeAccesibilidad(page)).toEqual([]);
});

test('tocar varias veces «Ingresar» deja un solo ingreso', async ({ page }) => {
  await abrir(page, '/ingresar', 'ingreso');
  await correo(page).fill('pedro@ejemplo.com');
  await contrasena(page).fill(CONTRASENA);
  let envios = 0;
  page.on('request', (pedido) => {
    if (pedido.method() === 'POST') envios += 1;
  });
  await boton(page).evaluate((uno: HTMLButtonElement) => {
    uno.click();
    uno.click();
    uno.click();
  });
  await expect(titulo(page)).toHaveText('Inicio');
  expect(envios).toBe(1);
});

test('sin conexión no se envía, y lo escrito queda', async ({ page, context }) => {
  await abrir(page, '/ingresar', 'ingreso');
  await context.setOffline(true);
  await expect(franja(page)).toBeVisible();
  await ingresar(page);
  await page.waitForTimeout(500);
  await expect(boton(page)).not.toHaveAttribute('aria-disabled');
  await expect(correo(page)).toHaveValue('marta@ejemplo.com');
  await context.setOffline(false);
  await expect(franja(page)).toHaveCount(0, { timeout: 10_000 });
  await boton(page).click();
  await expect(titulo(page)).toHaveText('Inicio');
});

test('si la base no responde, lo dice y lo escrito queda', async ({ page }) => {
  test.setTimeout(60_000);
  // La pantalla, de una que anda; y el envío, como si la base se hubiera caído después.
  await abrir(page, '/ingresar', 'ingreso');
  await page.route(/ingresar/, async (pedido) => {
    if (pedido.request().method() !== 'POST') return pedido.continue();
    return pedido.fulfill({ status: 500, body: 'detalle-interno' });
  });
  await ingresar(page);
  await expect(page.getByText('No se pudo enviar')).toBeVisible();
  await expect(correo(page)).toHaveValue('marta@ejemplo.com');
  await expect(page.locator('body')).not.toContainText('detalle-interno');

  await abrir(page, '/ingresar', 'baseCaida');
  await expect(titulo(page)).toHaveText('No se pudo cargar');
});

test('con una variable mal, lo que manda un programa sin abrir la pantalla tampoco entra', async ({
  page,
}) => {
  // Se copia el envío de una instalación que anda, con la contraseña buena.
  await abrir(page, '/ingresar', 'ingreso');
  const copiado = Promise.withResolvers<{ headers: Record<string, string>; data: Buffer }>();
  await page.route(/ingresar/, async (pedido) => {
    const envio = pedido.request();
    if (envio.method() !== 'POST') return pedido.continue();
    copiado.resolve({ headers: await envio.allHeaders(), data: envio.postDataBuffer()! });
    return pedido.abort();
  });
  await ingresar(page);
  const { headers, data } = await copiado.promise;
  const mandarA = async (instalacion: 'ingreso' | 'malConfigurada') => {
    const sitio = direccion('', instalacion);
    const respuesta = await page.request.post(`${sitio}/ingresar`, {
      headers: {
        ...headers,
        origin: sitio,
        host: new URL(sitio).host,
        referer: `${sitio}/ingresar`,
      },
      data,
      maxRedirects: 0,
    });
    return respuesta.headers()['set-cookie'] ?? '';
  };
  expect(await mandarA('malConfigurada')).toBe('');
  // En la que anda entra: la copia es buena.
  expect(await mandarA('ingreso')).toContain('sesion=');
});

test('si falta una variable dice cuál, y no muestra lo que tiene puesto', async ({ page }) => {
  for (const ruta of [
    '/',
    '/ingresar',
    '/olvide-mi-contrasena',
    '/primer-acceso',
    '/contrasena-nueva',
  ]) {
    const respuesta = await abrir(page, ruta, 'malConfigurada');
    await expect(titulo(page), ruta).toHaveText('Falta configurar LegajoHYS');
    await expect(page.locator('main')).toContainText('BETTER_AUTH_SECRET');
    await expect(page.locator('main')).toContainText('CRON_SECRET');
    await expect(page.locator('main')).not.toContainText('BETTER_AUTH_URL');
    expect(await respuesta!.text()).not.toContain('corta-y-secreta');
  }
  expect(await problemasDeAccesibilidad(page)).toEqual([]);
});
