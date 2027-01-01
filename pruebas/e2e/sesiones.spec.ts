import { expect, type Page, test } from '@playwright/test';
import { abrir, direccion } from './ayudas';
import { CONTRASENA } from './instalaciones';
import { ADENTRO, desdeOtraConexion } from './sesiones';

test.use({ storageState: ADENTRO.nadie });

const titulo = (page: Page) => page.getByRole('heading', { level: 1 });

async function ingresar(page: Page) {
  await page.getByLabel('Correo').fill('marta@ejemplo.com');
  await page.getByLabel('Contraseña', { exact: true }).fill(CONTRASENA);
  await page.getByRole('button', { name: 'Ingresar' }).click();
}
async function menu(page: Page, entrada: string) {
  await page.getByRole('button', { name: /^Tu usuario/ }).click();
  await page.getByRole('menuitem', { name: entrada }).click();
}

test('con dos pestañas, cerrar en una cierra la otra, que después vuelve a donde iba', async ({
  page,
  context,
}) => {
  await desdeOtraConexion(page);
  await abrir(page, '/', 'ingreso');
  await ingresar(page);
  await expect(titulo(page)).toHaveText('Inicio');
  const otra = await context.newPage();
  await abrir(otra, '/', 'ingreso');
  await expect(titulo(otra)).toHaveText('Inicio');

  await menu(page, 'Cerrar sesión');
  await expect(titulo(page)).toHaveText('Ingresar');
  await menu(otra, 'Registro de actividad');
  await expect(titulo(otra)).toHaveText('Ingresar');
  await ingresar(otra);
  await expect(otra).toHaveURL(direccion('/registro-de-actividad', 'ingreso'));
  await expect(titulo(otra)).toHaveText('Registro de actividad');
});

test('cerrar la sesión donde ya estaba cerrada lleva igual al ingreso', async ({
  page,
  context,
}) => {
  await desdeOtraConexion(page);
  await abrir(page, '/', 'ingreso');
  await ingresar(page);
  await expect(titulo(page)).toHaveText('Inicio');
  await context.clearCookies();
  await menu(page, 'Cerrar sesión');
  await expect(titulo(page)).toHaveText('Ingresar');
});

for (const queda of [true, false]) {
  test(`al cerrar y abrir el navegador, ${queda ? 'con «No cerrar sesión» se sigue adentro' : 'sin marcar nada hay que ingresar'}`, async ({
    page,
    browser,
  }) => {
    await desdeOtraConexion(page);
    await abrir(page, '/', 'ingreso');
    if (queda) await page.getByLabel('No cerrar sesión').check();
    await ingresar(page);
    await expect(titulo(page)).toHaveText('Inicio');
    const guardado = await page.context().storageState();
    // Lo que vence al cerrar el navegador no llega al otro.
    const cookies = guardado.cookies.filter(({ expires }) => expires > 0);
    const nuevo = await browser.newContext({ storageState: { cookies, origins: [] } });
    const otra = await nuevo.newPage();
    await abrir(otra, '/', 'ingreso');
    await expect(titulo(otra)).toHaveText(queda ? 'Inicio' : 'Ingresar');
    await nuevo.close();
  });
}
