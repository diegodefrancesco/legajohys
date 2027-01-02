import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { responder } from '@/lib/ingreso/responder';

// La base no hace falta: se la da por despierta.
vi.mock('@/lib/db/base', () => ({ obtenerBase: () => ({ execute: async () => undefined }) }));

const CLAVE = 'abcdefghijklmnopqrstuvwxyz012345';

describe('lo que se manda sin usuario', () => {
  beforeEach(() => {
    vi.stubEnv('BETTER_AUTH_SECRET', CLAVE);
    vi.stubEnv('BETTER_AUTH_URL', 'https://legajo.ejemplo.com');
    vi.stubEnv('CRON_SECRET', CLAVE);
  });
  afterEach(() => vi.unstubAllEnvs());

  it('con todo bien configurado se hace', async () => {
    expect(await responder(async () => 'hecho')).toBe('hecho');
  });

  it.each([
    ['CRON_SECRET', 'prueba12'],
    ['CRON_SECRET', ''],
    ['BETTER_AUTH_SECRET', CLAVE.slice(1)],
    ['BETTER_AUTH_URL', 'http://legajo.ejemplo.com'],
  ])('con %s en «%s» no se hace nada, y se va a donde dice cuál falta', async (cual, valor) => {
    vi.stubEnv(cual, valor);
    const hacer = vi.fn(async () => 'hecho');
    await expect(responder(hacer)).rejects.toMatchObject({
      digest: expect.stringContaining('/ingresar'),
    });
    expect(hacer).not.toHaveBeenCalled();
  });
});
