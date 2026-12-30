import { fileURLToPath } from 'node:url';
import { actualizarLaBase } from '../lib/db/actualizar';
import { leerDireccion } from '../lib/db/conexion';
import { esCopiaDePrueba } from '../lib/donde-se-publica';
import { correr } from './correr';

export const CARPETA_DE_CAMBIOS = fileURLToPath(new URL('../drizzle', import.meta.url));

export async function actualizarYContarlo(direccion: string): Promise<void> {
  const aplicados = await actualizarLaBase({ direccion, carpeta: CARPETA_DE_CAMBIOS });
  console.log(
    aplicados.length > 0
      ? `La base quedó al día. Se aplicó: ${aplicados.join(', ')}.`
      : 'La base está al día: no había cambios para aplicar.',
  );
}

if (import.meta.main) {
  await correr('No se actualizó la base, y esta versión no se publica', async () => {
    if (esCopiaDePrueba()) {
      console.log('Es una copia de prueba del hosting: no se toca la base.');
      return;
    }
    await actualizarYContarlo(leerDireccion());
  });
}
