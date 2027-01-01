import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';
import { INSTALACIONES } from './instalaciones';

export const PALETAS = ['Verde', 'Azul', 'Violeta', 'Grafito'];
export const MODOS = ['Claro', 'Oscuro'];
export const PARTES = ['piezas', 'con-barra', 'sin-barra', 'sin-encabezado', 'estados'];

/** Las que se abren sin ingresar. Están todas en la instalación «ingreso». */
export const SIN_USUARIO = [
  '/ingresar',
  '/olvide-mi-contrasena',
  '/contrasena-nueva',
  '/clave-de-emergencia',
  '/correos-de-prueba',
];

export function direccion(ruta: string, instalacion: keyof typeof INSTALACIONES = 'alDia'): string {
  return `http://localhost:${INSTALACIONES[instalacion].puerto}${ruta}`;
}

/** Abre una dirección y espera a que la pantalla ya responda. */
export async function abrir(
  page: Page,
  ruta: string,
  instalacion: keyof typeof INSTALACIONES = 'alDia',
) {
  return page.goto(direccion(ruta, instalacion), { waitUntil: 'networkidle' });
}

export async function elegir(page: Page, opcion: string): Promise<void> {
  await page.getByRole('radio', { name: opcion, exact: true }).check();
}

/** La franja de verdad, y no su dibujo en la página de muestra. */
export function franja(page: Page) {
  return page.locator('[role=status] > [data-franja]');
}

export async function seLeeSinMoverDeCostado(page: Page): Promise<void> {
  const sobra = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(sobra, page.url()).toBeLessThanOrEqual(0);
}

/** Lo que encuentra axe en la página, o solo en una parte, en una línea por problema. */
export async function problemasDeAccesibilidad(page: Page, parte = 'html'): Promise<string[]> {
  const { violations } = await new AxeBuilder({ page })
    .include(parte)
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
    .analyze();
  return violations.flatMap(({ id, nodes }) =>
    nodes.map(({ target, failureSummary }) => `${id}: ${target.join(' ')} — ${failureSummary}`),
  );
}
