import { fileURLToPath } from 'node:url';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { actualizarLaBase } from '@/lib/db/actualizar';
import { crearPool } from '@/lib/db/conexion';
import { estadoDeLaBase } from '@/lib/db/estado';
import { baseDescartable, cambiosDeEjemplo } from './preparar';

const CAMBIO_1 = { tag: '0000_crear_ejemplo', when: 1000 };
const CAMBIO_2 = { tag: '0001_sumar_detalle', when: 2000 };
const LOS_DE_LEGAJOHYS = fileURLToPath(new URL('../../drizzle', import.meta.url));

function abrirPool(direccion: string) {
  const pool = crearPool(direccion);
  onTestFinished(() => pool.end());
  return pool;
}

describe('el estado de la base', () => {
  it('recién publicada, está al día', async () => {
    const { direccion } = await baseDescartable();
    await actualizarLaBase({ direccion, carpeta: LOS_DE_LEGAJOHYS });
    expect(await estadoDeLaBase({ pool: abrirPool(direccion) })).toBe('al-dia');
  });

  it('sin preparar, no está al día', async () => {
    const { direccion } = await baseDescartable();
    expect(await estadoDeLaBase({ pool: abrirPool(direccion) })).toBe('faltan-cambios');
  });

  it('avisa si le falta un cambio de esta versión', async () => {
    const { direccion } = await baseDescartable();
    await actualizarLaBase({ direccion, carpeta: cambiosDeEjemplo('version-1') });
    const pool = abrirPool(direccion);
    expect(await estadoDeLaBase({ pool, cambios: [CAMBIO_1] })).toBe('al-dia');
    expect(await estadoDeLaBase({ pool, cambios: [CAMBIO_1, CAMBIO_2] })).toBe('faltan-cambios');
  });

  it('avisa si no responde', async () => {
    const pool = abrirPool('postgresql://ana:clave@127.0.0.1:1/ninguna');
    expect(await estadoDeLaBase({ pool, esperaMaxima: 700 })).toBe('no-responde');
  });

  it('sin la dirección cargada, también dice que no responde', async () => {
    vi.stubEnv('DATABASE_URL', undefined);
    onTestFinished(() => void vi.unstubAllEnvs());
    expect(await estadoDeLaBase({ esperaMaxima: 0 })).toBe('no-responde');
  });
});
