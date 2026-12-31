import { expect, type Page, test } from '@playwright/test';
import {
  abrir,
  direccion,
  elegir,
  MODOS,
  PALETAS,
  PARTES,
  problemasDeAccesibilidad,
} from './ayudas';

for (const parte of PARTES) {
  test(`axe no encuentra problemas en «${parte}», en todas las combinaciones`, async ({
    page,
    isMobile,
  }) => {
    test.setTimeout(90_000);
    await abrir(page, `/muestra/${parte}`);
    // Los colores no dependen del tamaño: en el teléfono alcanza con una paleta.
    for (const paleta of isMobile ? ['Verde'] : PALETAS) {
      for (const modo of MODOS) {
        await elegir(page, paleta);
        await elegir(page, modo);
        expect(await problemasDeAccesibilidad(page), `${paleta}, ${modo}`).toEqual([]);
      }
    }
  });
}

function seccion(page: Page, titulo: string) {
  return page.locator('section').filter({ has: page.getByRole('heading', { name: titulo }) });
}

test('cada estado y cada mensaje lleva su ícono y su palabra', async ({ page }) => {
  await abrir(page, '/muestra/piezas');
  for (const palabra of ['Vigente', 'Por vencer', 'Vencido', 'Por aprobar']) {
    const estado = seccion(page, 'Estados').getByText(palabra, { exact: true });
    await expect(estado).toBeVisible();
    await expect(estado.locator('svg')).toBeVisible();
  }
  for (const palabra of ['Error:', 'Atención:', 'Listo:']) {
    const mensaje = seccion(page, 'Mensajes').locator('div', { hasText: palabra }).last();
    await expect(mensaje).toBeVisible();
    await expect(mensaje.locator('xpath=..').locator('svg')).toBeVisible();
  }
});

test('al cambiar de paleta cambia lo suyo, y nunca los estados, los mensajes ni el rojo', async ({
  page,
}) => {
  await abrir(page, '/muestra/piezas');
  const pintura = (nombre: 'propios' | 'fijos') =>
    page.evaluate((cuales) => {
      const colores = (uno: Element) => {
        const { color, backgroundColor } = getComputedStyle(uno);
        return `${color} ${backgroundColor}`;
      };
      const botones = [...document.querySelectorAll('main button')];
      const conTexto = (texto: string) => botones.find((uno) => uno.textContent === texto)!;
      const titulo = (texto: string) =>
        [...document.querySelectorAll('h2')].find((uno) => uno.textContent === texto)!;
      return cuales === 'propios'
        ? [document.querySelector('header')!, conTexto('Subir documento')].map(colores)
        : [
            conTexto('Anular checklist'),
            ...titulo('Estados').parentElement!.querySelectorAll('span'),
            ...titulo('Mensajes').parentElement!.querySelectorAll(':scope > div'),
          ].map(colores);
    }, nombre);

  for (const modo of MODOS) {
    await elegir(page, modo);
    await elegir(page, 'Verde');
    const [propios, fijos] = [await pintura('propios'), await pintura('fijos')];
    expect(fijos).toHaveLength(8);
    for (const paleta of PALETAS.slice(1)) {
      await elegir(page, paleta);
      expect(await pintura('fijos')).toEqual(fijos);
      const ahora = await pintura('propios');
      ahora.forEach((color, i) => expect(color).not.toBe(propios[i]));
    }
  }
});

test('con la bordó, el botón de borrar no se confunde con el principal', async ({ page }) => {
  await abrir(page, '/muestra/piezas');
  await elegir(page, 'Bordó');
  for (const modo of MODOS) {
    await elegir(page, modo);
    const fondo = (nombre: string) =>
      page
        .getByRole('button', { name: nombre })
        .evaluate((boton) => getComputedStyle(boton).backgroundColor);
    expect(await fondo('Subir documento')).not.toBe(await fondo('Anular checklist'));
    await page.getByRole('button', { name: 'Borrar un documento' }).click();
    await expect(page.getByRole('alertdialog')).toBeVisible();
    expect(await problemasDeAccesibilidad(page)).toEqual([]);
    await page.getByRole('button', { name: 'Cancelar' }).click();
  }
});

test('mientras trabaja, un botón no se puede tocar dos veces', async ({ page }) => {
  await abrir(page, '/muestra/piezas');
  await page.getByRole('button', { name: 'Probar uno que tarda' }).dblclick();
  await page.getByRole('button', { name: 'Probar uno que tarda' }).press('Enter');
  await expect(page.getByText('Tocado: 1')).toBeVisible();
});

test('la lista desplegable y la casilla se usan con el teclado', async ({ page }) => {
  await abrir(page, '/muestra/piezas');
  const lista = page.getByRole('combobox', { name: 'Tipo de documento' });
  await lista.focus();
  await page.keyboard.press('ArrowDown');
  await expect(lista).toHaveValue('iluminacion');
  const conError = page.getByRole('combobox', { name: /Sector/ });
  await expect(conError).toHaveAttribute('aria-invalid', 'true');
  await expect(conError).toHaveAccessibleDescription(/Falta elegir el sector/);

  const casilla = page.getByRole('checkbox', { name: 'Mostrar los archivados' });
  await casilla.focus();
  await page.keyboard.press('Space');
  await expect(casilla).toBeChecked();
  // Se toca toda la etiqueta.
  await page.getByText('Mostrar los archivados').click();
  await expect(casilla).not.toBeChecked();
});

test('las pestañas se cambian tocando y con las flechas', async ({ page }) => {
  await abrir(page, '/muestra/piezas');
  const [fijos, puntuales] = ['Fijos', 'Puntuales'].map((name) => page.getByRole('tab', { name }));
  await expect(fijos!).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('region', { name: 'Lugares fijos' })).toBeVisible();
  await puntuales!.click();
  await expect(page.getByRole('tabpanel')).toHaveText('Todavía no hay lugares puntuales.');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('region', { name: 'Lugares fijos' })).toBeVisible();
});

test('la ventana común se cierra con la cruz, con Escape, tocando afuera y al guardar', async ({
  page,
}) => {
  await abrir(page, '/muestra/piezas');
  const boton = page.getByRole('button', { name: 'Sumar un sector' });
  const ventana = page.getByRole('dialog', { name: 'Sector nuevo' });
  for (const cerrar of [
    () => ventana.getByRole('button', { name: 'Cerrar la ventana' }).click(),
    () => page.keyboard.press('Escape'),
    () => page.mouse.click(5, 5),
    () => ventana.getByRole('button', { name: 'Guardar sector' }).click(),
  ]) {
    await boton.click();
    await expect(ventana).toBeVisible();
    expect(await problemasDeAccesibilidad(page)).toEqual([]);
    await cerrar();
    await expect(ventana).toBeHidden();
    await expect(boton).toBeFocused();
  }
  await expect(page.getByText('Se guardó').first()).toBeVisible();
});

test('la muestra dice cuánto vale cada medida', async ({ page, isMobile }) => {
  await abrir(page, '/muestra/piezas');
  const valor = (medida: string) =>
    page
      .getByRole('region', { name: 'Lista de medidas' })
      .getByRole('row')
      .filter({ has: page.getByRole('cell', { name: medida, exact: true }) })
      .getByRole('cell')
      .nth(1);
  await expect(valor('Alto toque')).toHaveText(isMobile ? '44 píxeles' : '40 píxeles');
  await expect(valor('Espacio 1')).toHaveText(/^\d+ píxeles$/);
});

test('las letras son las propias, y ningún pedido sale a otro sitio', async ({ page }) => {
  const afuera: string[] = [];
  page.on('request', (pedido) => {
    const { protocol, origin } = new URL(pedido.url());
    if (protocol.startsWith('http') && origin !== new URL(direccion('/')).origin) {
      afuera.push(pedido.url());
    }
  });
  for (const ruta of ['/', '/muestra', ...PARTES.map((parte) => `/muestra/${parte}`), '/x']) {
    await abrir(page, ruta);
  }
  expect(afuera).toEqual([]);

  await abrir(page, '/muestra/piezas');
  const cargadas = await page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].filter((una) => una.status === 'loaded').map((una) => una.family);
  });
  expect(new Set(cargadas)).toEqual(new Set(['Inter', 'Outfit']));
});
