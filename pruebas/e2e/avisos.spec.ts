import { expect, type Page, test } from '@playwright/test';
import { abrir, franja } from './ayudas';

const avisos = (page: Page) =>
  page.getByRole('region', { name: 'Avisos' }).locator('> [role=dialog]:visible');

const bordes = (page: Page, donde: string) =>
  page.locator(donde).evaluate((uno) => {
    const { top, bottom, left, right } = uno.getBoundingClientRect();
    return { top, bottom, left, right };
  });

test('un aviso sale arriba, al centro y debajo del encabezado, y se va solo', async ({ page }) => {
  await abrir(page, '/muestra/estados');
  await page.getByRole('button', { name: 'Mostrar un aviso' }).click();
  await expect(avisos(page)).toHaveCount(1);
  await expect(avisos(page)).toHaveText('Se guardó');
  await expect(avisos(page).locator('svg').first()).toBeVisible();
  await page.waitForTimeout(600);

  const encabezado = await bordes(page, 'header');
  const aviso = (await avisos(page).boundingBox())!;
  expect(aviso.y).toBeGreaterThanOrEqual(encabezado.bottom);
  expect(aviso.y - encabezado.bottom).toBeLessThan(40);
  const centro = (encabezado.left + encabezado.right) / 2;
  expect(Math.abs(aviso.x + aviso.width / 2 - centro)).toBeLessThan(2);

  // Con el mouse encima, espera.
  await avisos(page).hover();
  await page.waitForTimeout(4_000);
  await expect(avisos(page)).toHaveCount(1);
  await page.mouse.move(0, 700);
  await expect(avisos(page)).toHaveCount(0, { timeout: 4_500 });
});

test('un aviso se cierra a mano', async ({ page }) => {
  await abrir(page, '/muestra/estados');
  await page.getByRole('button', { name: 'Mostrar un aviso' }).click();
  await page.getByRole('button', { name: 'Cerrar el aviso' }).click();
  await expect(avisos(page)).toHaveCount(0, { timeout: 1_500 });
});

test('varios avisos y la franja se ven a la vez, sin taparse ni tapar el encabezado', async ({
  page,
}) => {
  await abrir(page, '/muestra/estados');
  await page.getByRole('button', { name: 'Mostrar varios avisos' }).click();
  await page.context().setOffline(true);
  await expect(franja(page)).toBeVisible();
  await expect(avisos(page)).toHaveCount(3);
  // Para que no se vayan mientras se mide.
  await avisos(page).first().hover();
  await page.waitForTimeout(600);

  const cajas = [
    await bordes(page, 'header'),
    await bordes(page, '[role=status] > [data-franja]'),
    ...(await avisos(page).evaluateAll((todos) =>
      todos.map((uno) => {
        const { top, bottom } = uno.getBoundingClientRect();
        return { top, bottom };
      }),
    )),
  ];
  cajas.reduce((anterior, caja) => {
    expect(caja.top).toBeGreaterThanOrEqual(anterior.bottom - 0.5);
    return caja;
  });
});

test('el error queda al lado del campo hasta que se corrige', async ({ page }) => {
  await abrir(page, '/muestra/estados');
  const campo = page.getByRole('textbox', { name: /Nombre de la empresa/ });
  const error = page.getByText('Falta el nombre de la empresa.');
  await expect(error).toHaveCount(0);

  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(error).toBeVisible();
  await expect(avisos(page)).toHaveCount(0);
  await expect(campo).toBeFocused();
  await expect(campo).toHaveAttribute('aria-invalid', 'true');
  await expect(campo).toHaveAccessibleDescription(/Falta el nombre de la empresa/);
  // Más que lo que dura un aviso.
  await page.waitForTimeout(6_000);
  await expect(error).toBeVisible();

  await campo.fill('Empresa Ejemplo SA');
  await expect(error).toHaveCount(0);
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(avisos(page)).toHaveText('Se guardó');
});

test('la ventana de borrar dice qué se borra, y «Cancelar» o Escape no borran', async ({
  page,
}) => {
  await abrir(page, '/muestra/estados');
  const boton = page.getByRole('button', { name: 'Borrar un documento' });
  const ventana = page.getByRole('alertdialog', { name: '¿Borrar «Medición de ruido»?' });

  for (const cerrar of [
    () => ventana.getByRole('button', { name: 'Cancelar' }).click(),
    () => page.keyboard.press('Escape'),
    // El foco arranca en «Cancelar»: apretar Enter sin mirar no borra.
    () => page.keyboard.press('Enter'),
  ]) {
    await boton.click();
    await expect(ventana).toBeVisible();
    await expect(ventana).toContainText('Es de Planta Norte, con fecha 14/08/2026.');
    await expect(ventana.getByRole('button', { name: 'Cancelar' })).toBeFocused();
    await cerrar();
    await expect(ventana).toBeHidden();
    await expect(boton).toBeVisible();
    await expect(avisos(page)).toHaveCount(0);
  }

  await boton.click();
  await ventana.getByRole('button', { name: 'Borrar documento' }).click();
  await expect(ventana).toBeHidden();
  await expect(avisos(page)).toHaveText('Se borró');
});

test('si el borrado falla, la ventana lo dice y no se cierra', async ({ page }) => {
  await abrir(page, '/muestra/estados');
  await page.getByRole('button', { name: 'Borrar uno que falla' }).click();
  const ventana = page.getByRole('alertdialog');
  await ventana.getByRole('button', { name: 'Borrar documento' }).click();
  // Ya se confirmó: mientras trabaja no se puede cancelar.
  await page.keyboard.press('Escape');
  await expect(ventana.getByRole('alert')).toContainText('No se pudo completar.');
  await expect(avisos(page)).toHaveCount(0);
  await ventana.getByRole('button', { name: 'Cancelar' }).click();
  await expect(ventana).toBeHidden();
});
