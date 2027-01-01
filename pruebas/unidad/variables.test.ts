import { describe, expect, it } from 'vitest';
import { claveDeEmergencia, direccionDelSitio, variablesQueFaltan } from '@/lib/variables';

const CLAVE = 'abcdefghijklmnopqrstuvwxyz012345';
const COMPLETO = {
  BETTER_AUTH_SECRET: CLAVE,
  BETTER_AUTH_URL: 'https://legajo.ejemplo.com',
  CRON_SECRET: CLAVE,
};
const cuales = (cambio: Record<string, string | undefined>) =>
  variablesQueFaltan({ ...COMPLETO, ...cambio }).map(({ variable }) => variable);

describe('las variables del ingreso', () => {
  it('con todas bien no falta ninguna, y sobran los espacios de las puntas', () => {
    expect(cuales({})).toEqual([]);
    expect(cuales({ CRON_SECRET: ` ${CLAVE}\n` })).toEqual([]);
  });

  it.each(['BETTER_AUTH_SECRET', 'CRON_SECRET'])('%s tiene que estar y ser larga', (cual) => {
    for (const mala of [undefined, '', '   ', CLAVE.slice(1), ` ${CLAVE.slice(1)} `]) {
      expect(cuales({ [cual]: mala }), String(mala)).toEqual([cual]);
    }
  });

  it('la dirección va con https, salvo en la propia computadora', () => {
    for (const mala of [
      undefined,
      '',
      'legajo.ejemplo.com',
      'http://legajo.ejemplo.com',
      'http://localhost.ejemplo.com',
      'ftp://localhost',
      'javascript:alert(1)',
    ]) {
      expect(cuales({ BETTER_AUTH_URL: mala }), String(mala)).toEqual(['BETTER_AUTH_URL']);
    }
    expect(cuales({ BETTER_AUTH_URL: 'http://localhost:3000' })).toEqual([]);
  });

  it('dice todas las que faltan juntas, y nunca lo que tienen cargado', () => {
    const entorno = {
      BETTER_AUTH_SECRET: 'corta-y-secreta',
      BETTER_AUTH_URL: 'http://direccion-secreta.ejemplo.com',
      CRON_SECRET: 'otra-secreta',
    };
    const faltan = variablesQueFaltan(entorno);
    expect(faltan).toHaveLength(3);
    expect(JSON.stringify(faltan)).not.toContain('secreta');
  });

  it('de la dirección del sitio toma solo el dominio', () => {
    for (const BETTER_AUTH_URL of [
      'https://legajo.ejemplo.com/',
      ' https://legajo.ejemplo.com/a?b',
    ]) {
      expect(direccionDelSitio({ BETTER_AUTH_URL })).toBe('https://legajo.ejemplo.com');
    }
  });

  it('la clave de emergencia puede no estar, ser corta o servir', () => {
    const con = (CLAVE_DE_EMERGENCIA?: string) => claveDeEmergencia({ CLAVE_DE_EMERGENCIA });
    expect(con()).toBe('no-esta');
    expect(con('  ')).toBe('no-esta');
    expect(con(CLAVE.slice(0, 19))).toBe('corta');
    expect(con(` ${CLAVE.slice(0, 20)} `)).toEqual({ clave: CLAVE.slice(0, 20) });
  });
});
