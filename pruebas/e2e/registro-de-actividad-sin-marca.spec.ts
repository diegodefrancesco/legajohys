import { expect, test } from '@playwright/test';
import { abrir } from './ayudas';

const RUTA = '/registro-de-actividad';
const DEL_REGISTRO = /Registro de actividad|Marta|Empresa Ejemplo|Filtrar|Qué pasó|Todavía no hay/;

test('sin la marca, la pantalla da lo mismo que una que no existe', async ({ page }) => {
  const vistas = [];
  for (const ruta of ['/cualquier-cosa', RUTA, `${RUTA}?clase=borrado&pagina=2`]) {
    const respuesta = await abrir(page, ruta, 'sinMarca');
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

test('sin la marca, tampoco llega nada desde un enlace, ni se ofrece', async ({ page }) => {
  await abrir(page, '/', 'sinMarca');
  await expect(page.getByRole('link', { name: /registro/i })).toHaveCount(0);
  // Lo mismo que pide un enlace, que recibe la pantalla sin la página entera.
  const texto = await page.evaluate(
    async (ruta) => (await fetch(ruta, { headers: { RSC: '1' } })).text(),
    RUTA,
  );
  expect(texto.length).toBeGreaterThan(0);
  expect(texto).not.toMatch(DEL_REGISTRO);
});
