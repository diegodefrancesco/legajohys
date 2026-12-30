import { describe, expect, it } from 'vitest';
import { consultarFallas, revisarLibrerias } from '@/lib/librerias';

const HOY = '2030-06-15';
const CODIGO = 'GHSA-aaaa-bbbb-cccc';

function respuesta(...gravedades: string[]): string {
  const fallas = gravedades.map((severity, i) => [
    String(i),
    { github_advisory_id: CODIGO, severity, module_name: 'libreria-ejemplo', title: 'Una falla' },
  ]);
  return JSON.stringify({ advisories: Object.fromEntries(fallas), metadata: {} });
}

function revisar(gravedad: string, excepciones: unknown = []) {
  return revisarLibrerias({ respuesta: respuesta(gravedad), excepciones, hoy: HOY });
}

describe('revisar las librerías', () => {
  it('sin fallas, no frena ni avisa', () => {
    const resultado = revisarLibrerias({ respuesta: respuesta(), excepciones: [], hoy: HOY });
    expect(resultado).toEqual({ frenan: [], avisos: [] });
  });

  it.each(['high', 'critical', 'una-que-no-existe'])('una falla «%s» frena', (gravedad) => {
    const { frenan } = revisar(gravedad);
    expect(frenan).toHaveLength(1);
    expect(frenan[0]).toContain('libreria-ejemplo');
    expect(frenan[0]).toContain(CODIGO);
  });

  it.each(['info', 'low', 'moderate'])('una falla «%s» se avisa y no frena', (gravedad) => {
    const { frenan, avisos } = revisar(gravedad);
    expect(frenan).toEqual([]);
    expect(avisos).toHaveLength(1);
  });

  it('respeta una excepción vigente, también el día en que vence', () => {
    for (const vence of ['2030-12-31', HOY]) {
      const { frenan, avisos } = revisar('high', [
        { codigo: CODIGO, motivo: 'No nos toca', vence },
      ]);
      expect(frenan).toEqual([]);
      expect(avisos[0]).toContain('excepción vigente');
    }
  });

  it('una excepción de otra falla no sirve', () => {
    const otra = { codigo: 'GHSA-xxxx-yyyy-zzzz', motivo: 'Es otra', vence: '2030-12-31' };
    expect(revisar('high', [otra]).frenan).toHaveLength(1);
  });

  it('una excepción vencida vuelve a frenar', () => {
    const vencida = { codigo: CODIGO, motivo: 'No nos toca', vence: '2030-06-14' };
    const { frenan } = revisar('high', [vencida]);
    expect(frenan[0]).toContain('venció');
    expect(frenan[1]).toContain('libreria-ejemplo');
  });

  it.each([
    ['sin motivo', { codigo: CODIGO, vence: '2030-12-31' }],
    ['con el motivo vacío', { codigo: CODIGO, motivo: ' ', vence: '2030-12-31' }],
    ['sin vencimiento', { codigo: CODIGO, motivo: 'No nos toca' }],
    ['con una fecha que no existe', { codigo: CODIGO, motivo: 'No nos toca', vence: '2030-02-31' }],
    ['con la fecha al revés', { codigo: CODIGO, motivo: 'No nos toca', vence: '31/12/2030' }],
    ['sin código', { motivo: 'No nos toca', vence: '2030-12-31' }],
    ['vacía', null],
  ])('una excepción %s frena, y no vale', (_, excepcion) => {
    expect(revisar('high', [excepcion]).frenan).toHaveLength(2);
  });

  it('el archivo de excepciones tiene que ser una lista', () => {
    expect(revisar('low', { codigo: CODIGO }).frenan).toHaveLength(1);
  });

  it('lee entera una respuesta de varios megas', () => {
    const texto = consultarFallas('node -p "String(7).repeat(3000000)"');
    expect(texto.trim()).toHaveLength(3_000_000);
  });

  it.each(['', 'fetch failed', 'null', '{}', '{"error":{"code":"ECONNREFUSED"}}'])(
    'si no se pudo consultar (%s), frena',
    (texto) => {
      const { frenan } = revisarLibrerias({ respuesta: texto, excepciones: [], hoy: HOY });
      expect(frenan[0]).toContain('No se pudo consultar');
    },
  );
});
