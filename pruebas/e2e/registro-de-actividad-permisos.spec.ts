import { expect, type Page, test } from '@playwright/test';
import { abrir } from './ayudas';
import { ADENTRO } from './sesiones';

const RUTA = '/registro-de-actividad';
const DEL_REGISTRO = /Registro de actividad|Marta|Empresa Ejemplo|Filtrar|Qué pasó|Todavía no hay/;

/** Lo mismo que pide un enlace, que recibe la pantalla sin la página entera. */
const comoUnEnlace = (page: Page) =>
  page.evaluate(
    async (ruta) => (await fetch(ruta, { headers: { RSC: '1' } })).text(),
    `${RUTA}?clase=acceso`,
  );

for (const instalacion of ['alDia', 'sinMarca'] as const) {
  test(`en ${instalacion}, un propietario lo abre desde su menú`, async ({ page }) => {
    await abrir(page, '/', instalacion);
    await page.getByRole('button', { name: /^Tu usuario/ }).click();
    await page.getByRole('menuitem', { name: 'Registro de actividad' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Registro de actividad');
    await expect(page.locator('tbody tr')).toHaveCount(25);
    await expect(page.locator('footer')).toContainText('Consultora Ejemplo');
  });
}

test.describe('un colaborador', () => {
  test.use({ storageState: ADENTRO.pedro });

  test('recibe lo mismo que en una dirección que no existe', async ({ page }) => {
    const vistas = [];
    for (const ruta of ['/cualquier-cosa', RUTA, `${RUTA}?clase=borrado&pagina=2`]) {
      const respuesta = await abrir(page, ruta);
      expect(await respuesta!.text(), ruta).not.toMatch(DEL_REGISTRO);
      vistas.push({
        codigo: respuesta!.status(),
        titulo: await page.title(),
        pantalla: await page.locator('body').innerText(),
      });
    }
    expect(vistas[0]!.codigo).toBe(404);
    expect(vistas[0]!.pantalla).toContain('Esto no existe, o no tenés acceso');
    for (const vista of vistas) expect(vista).toEqual(vistas[0]);
  });

  test('no lo tiene en su menú, ni le llega nada desde un enlace', async ({ page }) => {
    await abrir(page, '/');
    await page.getByRole('button', { name: /^Tu usuario/ }).click();
    await expect(page.getByRole('menuitem', { name: 'Cerrar sesión' })).toBeVisible();
    await expect(page.getByRole('menuitem', { name: 'Registro de actividad' })).toHaveCount(0);
    expect(await comoUnEnlace(page)).not.toMatch(DEL_REGISTRO);
  });
});

test.describe('sin sesión', () => {
  test.use({ storageState: ADENTRO.nadie });

  test('se va al ingreso, y no llega ningún dato', async ({ page, request }) => {
    const sola = await request.get(`http://localhost:31001${RUTA}`, { maxRedirects: 0 });
    expect(sola.status()).toBe(307);
    expect(await sola.text()).not.toMatch(DEL_REGISTRO);
    await abrir(page, `${RUTA}?clase=acceso`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ingresar');
    expect(new URL(page.url()).searchParams.get('volver')).toBe(`${RUTA}?clase=acceso`);
    expect(await comoUnEnlace(page)).not.toMatch(DEL_REGISTRO);
  });
});
