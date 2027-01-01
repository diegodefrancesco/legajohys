import { createHmac } from 'node:crypto';
import type { Page } from '@playwright/test';
import { ENCABEZADO_IP, SECRETO } from './instalaciones';

/** Las sesiones que `preparar.ts` deja abiertas. */
export const SESIONES = {
  marta: 'sesion-abierta-de-marta-en-las-pruebas',
  pedro: 'sesion-abierta-de-pedro-en-las-pruebas',
};

/** Lo que guarda el navegador de alguien que ya ingresó. */
function navegadorDe(token: string) {
  const firma = createHmac('sha256', SECRETO).update(token).digest('base64');
  return {
    origins: [],
    cookies: [
      {
        name: 'sesion',
        value: encodeURIComponent(`${token}.${firma}`),
        // Vale para todas las instalaciones: el puerto no separa las cookies.
        domain: 'localhost',
        path: '/',
        expires: -1,
        httpOnly: true,
        secure: false,
        sameSite: 'Lax' as const,
      },
    ],
  };
}

/** Con quién empieza una prueba. Marta es propietaria, y Pedro, colaborador. */
export const ADENTRO = {
  marta: navegadorDe(SESIONES.marta),
  pedro: navegadorDe(SESIONES.pedro),
  nadie: { origins: [], cookies: [] },
};

/** Lo demás que recuerda el navegador. */
export function sinLaSesion<C extends { name: string }>(cookies: C[]): C[] {
  return cookies.filter(({ name }) => name !== 'sesion');
}

/** Pone a la prueba en otra conexión a internet, para que sus errores no frenen a las demás. */
export async function desdeOtraConexion(page: Page): Promise<void> {
  const parte = () => 1 + Math.floor(Math.random() * 250);
  await page
    .context()
    .setExtraHTTPHeaders({ [ENCABEZADO_IP]: `10.${parte()}.${parte()}.${parte()}` });
}
