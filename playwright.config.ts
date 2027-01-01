import { defineConfig, devices } from '@playwright/test';
import { INSTALACIONES } from './pruebas/e2e/instalaciones';
import { ADENTRO } from './pruebas/e2e/sesiones';

export default defineConfig({
  testDir: './pruebas/e2e',
  forbidOnly: !!process.env.CI,
  // De a tres archivos: de a uno, tardarían demasiado para el control de cada Pull Request.
  workers: 3,
  reporter: 'list',
  // Todas empiezan con Marta adentro, que es propietaria. Las del ingreso lo sacan.
  use: { trace: 'retain-on-failure', storageState: ADENTRO.marta },
  projects: [
    { name: 'telefono', use: { ...devices['Pixel 7'] } },
    { name: 'escritorio', use: { ...devices['Desktop Chrome'] } },
  ],
  // La misma aplicación ya armada, prendida una vez por cada situación.
  webServer: Object.values(INSTALACIONES).map(({ puerto, entorno }) => ({
    command: `pnpm exec next start --port ${puerto}`,
    port: puerto,
    env: entorno,
    reuseExistingServer: false,
  })),
});
