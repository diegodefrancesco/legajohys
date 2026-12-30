import { describe, expect, it } from 'vitest';
import { esCopiaDePrueba } from '@/lib/donde-se-publica';

describe('reconocer una copia de prueba del hosting', () => {
  it.each(['deploy-preview', 'branch-deploy', 'dev', 'otra-cosa'])('en Netlify, «%s»', (valor) => {
    expect(esCopiaDePrueba({ NETLIFY: 'true', CONTEXT: valor })).toBe(true);
  });

  it.each(['preview', 'development', 'otra-cosa'])('en Vercel, «%s»', (valor) => {
    expect(esCopiaDePrueba({ VERCEL_ENV: valor })).toBe(true);
  });

  it('la publicación de verdad no lo es', () => {
    expect(esCopiaDePrueba({ NETLIFY: 'true', CONTEXT: 'production' })).toBe(false);
    expect(esCopiaDePrueba({ VERCEL_ENV: 'production' })).toBe(false);
  });

  it('un hosting desconocido o un servidor propio, tampoco', () => {
    expect(esCopiaDePrueba({})).toBe(false);
    expect(esCopiaDePrueba({ CONTEXT: 'mi-servidor' })).toBe(false);
  });
});
