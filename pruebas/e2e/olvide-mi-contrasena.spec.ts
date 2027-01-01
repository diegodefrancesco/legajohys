import { expect, type Page, test } from '@playwright/test';
import { abrir, direccion, problemasDeAccesibilidad } from './ayudas';
import { CLAVE_DIARIA } from './instalaciones';
import { ADENTRO, desdeOtraConexion } from './sesiones';

test.use({ storageState: ADENTRO.nadie });
test.beforeEach(({ page }) => desdeOtraConexion(page));

const titulo = (page: Page) => page.getByRole('heading', { level: 1 });

async function pedirEnlace(page: Page, correo: string) {
  await abrir(page, '/ingresar', 'ingreso');
  await page.getByRole('link', { name: 'Olvidé mi contraseña' }).click();
  await expect(titulo(page)).toHaveText('Olvidé mi contraseña');
  await page.getByLabel('Correo').fill(correo);
  await page.getByRole('button', { name: 'Mandar el enlace' }).click();
  await expect(page.getByText('Si ese correo es de un usuario')).toBeVisible();
  return page.locator('main').innerText();
}

test('con el enlace del correo se elige otra contraseña, y se entra', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'Cambia la contraseña de un usuario: alcanza con una vez.');
  test.setTimeout(60_000);
  const conInventado = await pedirEnlace(page, 'nadie@ejemplo.com');
  expect(await pedirEnlace(page, 'carla@ejemplo.com')).toBe(conInventado);
  expect(await problemasDeAccesibilidad(page)).toEqual([]);

  await page.getByRole('link', { name: 'Ver los que se habrían mandado' }).click();
  await page.getByLabel('Clave de la tarea diaria', { exact: true }).fill('cualquiera');
  await page.getByRole('button', { name: 'Ver los correos' }).click();
  await expect(page.getByText('La clave no es correcta')).toBeVisible();
  await expect(page.locator('main')).not.toContainText('carla@');
  await page.getByLabel('Clave de la tarea diaria', { exact: true }).fill(CLAVE_DIARIA);
  await page.getByRole('button', { name: 'Ver los correos' }).click();
  await expect(page.locator('main')).toContainText('carla@ejemplo.com');
  await expect(page.locator('main')).not.toContainText('nadie@');
  expect(await problemasDeAccesibilidad(page)).toEqual([]);

  const enlace = page.getByRole('link', { name: /contrasena-nueva/ }).first();
  const href = (await enlace.getAttribute('href'))!;
  expect(href).toMatch(/^http:\/\/localhost:31007\/contrasena-nueva\?clave=[\w-]{43}$/);
  await enlace.click();
  await expect(titulo(page)).toHaveText('Elegí otra contraseña');
  const campo = page.getByLabel('Contraseña nueva', { exact: true });
  for (const [mala, motivo] of [
    ['12345678', /de las más usadas/],
    ['Consultora Ejemplo', /fácil de adivinar/],
    ['corta', /8 caracteres o más/],
  ] as const) {
    await campo.fill(mala);
    await page.getByRole('button', { name: 'Guardar la contraseña' }).click();
    await expect(campo).toHaveAccessibleDescription(motivo);
  }
  expect(await problemasDeAccesibilidad(page)).toEqual([]);
  await campo.fill('mate río lámpara verde');
  await page.getByRole('button', { name: 'Guardar la contraseña' }).click();
  await expect(page.getByText('Tu contraseña quedó cambiada')).toBeVisible();
  await page.getByLabel('Correo').fill('carla@ejemplo.com');
  await page.getByLabel('Contraseña', { exact: true }).fill('mate río lámpara verde');
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(titulo(page)).toHaveText('Inicio');

  await page.goto(href);
  await expect(titulo(page)).toHaveText('Este enlace ya no sirve');
  await expect(page.locator('main')).not.toContainText(/carla/i);
  await page.getByRole('link', { name: 'Pedir otro enlace' }).click();
  await expect(titulo(page)).toHaveText('Olvidé mi contraseña');
});

test('un enlace inventado no sirve, y se puede volver al ingreso', async ({ page }) => {
  await abrir(page, '/contrasena-nueva?clave=inventada&clave=otra', 'ingreso');
  await expect(titulo(page)).toHaveText('Este enlace ya no sirve');
  expect(await problemasDeAccesibilidad(page)).toEqual([]);
  await page.getByRole('link', { name: 'Volver al ingreso' }).click();
  await expect(titulo(page)).toHaveText('Ingresar');
});

test('sin poder mandar correos, lo dice esa pantalla y no el ingreso', async ({ page }) => {
  await abrir(page, '/ingresar', 'sinMarca');
  await expect(page.locator('main')).not.toContainText(/no puede mandar|emergencia/);
  await page.getByRole('link', { name: 'Olvidé mi contraseña' }).click();
  await expect(page.getByText('todavía no puede mandar correos')).toBeVisible();
  await expect(page.locator('main')).toContainText('Si sos colaborador, pedile ayuda');
  await expect(page.locator('main')).toContainText(
    'Si sos propietario, podés entrar con una clave',
  );
  await expect(page.locator('input')).toHaveCount(0);
  expect(await problemasDeAccesibilidad(page)).toEqual([]);
});

test('los correos de prueba no existen sin la marca', async ({ page }) => {
  const respuesta = await abrir(page, '/correos-de-prueba', 'sinMarca');
  expect(respuesta!.status()).toBe(404);
  expect(await respuesta!.text()).not.toMatch(/correos de prueba|tarea diaria/i);
});

test('si todavía no se mandó ninguno, lo dice', async ({ page }) => {
  await abrir(page, '/correos-de-prueba', 'sinActividad');
  await page.getByLabel('Clave de la tarea diaria', { exact: true }).fill(CLAVE_DIARIA);
  await page.getByRole('button', { name: 'Ver los correos' }).click();
  await expect(page.getByText('Todavía no se mandó ningún correo')).toBeVisible();
  await expect(page).toHaveURL(direccion('/correos-de-prueba', 'sinActividad'));
});
