import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import manifest from '@/app/manifest';

const leer = (ruta: string) => readFileSync(new URL(`../../${ruta}`, import.meta.url));

describe('los íconos', () => {
  it.each([
    ['app/icon.svg', 'logos/favicon.svg'],
    ['app/apple-icon.png', 'logos/apple-touch-icon.png'],
  ])('%s es el mismo que %s', (icono, logo) => {
    expect(leer(icono).equals(leer(logo))).toBe(true);
  });

  it.each([192, 512])('el de Android de %i mide lo que dice', (lado) => {
    const png = leer(`public/icono-${lado}.png`);
    expect(png.subarray(1, 4).toString()).toBe('PNG');
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([lado, lado]);
  });

  it('se llama LegajoHYS y se abre en su propia ventana, desde el inicio', () => {
    const datos = manifest();
    expect(datos).toMatchObject({
      name: 'LegajoHYS',
      short_name: 'LegajoHYS',
      display: 'standalone',
      start_url: '/',
      scope: '/',
    });
    for (const { src } of datos.icons!) expect(leer(`public${src}`).length).toBeGreaterThan(0);
  });
});
