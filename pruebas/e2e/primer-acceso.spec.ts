import { expect, test } from '@playwright/test';
import { abrir, direccion, problemasDeAccesibilidad, seLeeSinMoverDeCostado } from './ayudas';
import { CLAVE_DIARIA } from './instalaciones';
import { ADENTRO } from './sesiones';

test.use({ storageState: ADENTRO.nadie });

test('una instalación nueva se empieza a usar, una sola vez', async ({ page, isMobile }) => {
  test.skip(isMobile, 'La instalación se estrena una vez. Los anchos se miran acá.');
  const titulo = page.getByRole('heading', { level: 1 });
  for (const ruta of [
    '/',
    '/ingresar',
    '/registro-de-actividad',
    '/olvide-mi-contrasena',
    '/contrasena-nueva',
    '/cualquier-cosa',
  ]) {
    await abrir(page, ruta, 'nueva');
    await expect(titulo, ruta).toHaveText('Empezar a usar LegajoHYS');
  }
  await expect(page.locator('footer')).toHaveText('Hecho con LegajoHYS');
  for (const width of [320, 768, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await seLeeSinMoverDeCostado(page);
  }

  const campo = (nombre: string) => page.getByLabel(new RegExp(`^${nombre}`));
  const crear = page.getByRole('button', { name: 'Crear y entrar' });
  await campo('Clave de la tarea diaria').fill('cualquiera');
  await campo('Nombre \\(').fill('Marta');
  await campo('Apellido').fill('Ejemplo');
  await campo('Nombre de tu consultora').fill('Consultora Ejemplo');
  await campo('Correo').fill('marta@ejemplo.com');
  await crear.click();
  const clave = campo('Clave de la tarea diaria');
  await expect(clave).toHaveAccessibleDescription(/La clave no es correcta/);
  await expect(clave).toBeFocused();
  await expect(campo('Apellido')).toHaveValue('Ejemplo');
  // Con la clave equivocada no dice que también falta la contraseña.
  await expect(campo('Contraseña')).not.toHaveAttribute('aria-invalid');

  await clave.fill(CLAVE_DIARIA);
  await campo('Contraseña').fill('Marta2027!');
  await crear.click();
  await expect(campo('Contraseña')).toHaveAccessibleDescription(/fácil de adivinar/);
  await expect(clave).toHaveValue(CLAVE_DIARIA);
  expect(await problemasDeAccesibilidad(page)).toEqual([]);

  await campo('Contraseña').fill('mate río lámpara verde');
  await crear.click();
  await expect(titulo).toHaveText('Inicio');
  await expect(page.locator('header')).toContainText('Consultora Ejemplo');
  await abrir(page, '/registro-de-actividad', 'nueva');
  // El intento con la clave equivocada, y la creación.
  await expect(page.locator('tbody tr')).toHaveCount(2);

  await page.context().clearCookies();
  await abrir(page, '/primer-acceso', 'nueva');
  await expect(page).toHaveURL(direccion('/ingresar', 'nueva'));
});
