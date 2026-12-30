import { describe, expect, it, vi } from 'vitest';
import { DIRECCION_DE_LA_COMPUTADORA } from '@/lib/computadora';
import { confirmarLaBase } from '@/lib/confirmar-base';

const DE_INTERNET = 'postgresql://ana:clave-secreta@servidor.example:5432/legajo_prueba';

function responder(respuesta: string) {
  return vi.fn(async (pregunta: string) => (pregunta ? respuesta : ''));
}

describe('confirmar qué base se borra', () => {
  it('la de la computadora no pide nada', async () => {
    const preguntar = responder('');
    expect(await confirmarLaBase(DIRECCION_DE_LA_COMPUTADORA, preguntar)).toBe(true);
    expect(preguntar).not.toHaveBeenCalled();
  });

  it('otra muestra el servidor y la base, sin el usuario ni la clave', async () => {
    const preguntar = responder('legajo_prueba');
    expect(await confirmarLaBase(DE_INTERNET, preguntar)).toBe(true);
    const pregunta = preguntar.mock.calls[0]![0];
    expect(pregunta).toContain('servidor.example');
    expect(pregunta).toContain('legajo_prueba');
    expect(pregunta).not.toContain('clave-secreta');
    expect(pregunta).not.toContain('ana');
  });

  it('muestra el servidor verdadero, aunque la dirección lo cambie al final', async () => {
    const preguntar = responder('');
    await confirmarLaBase('postgresql:///legajo?host=servidor.example', preguntar);
    expect(preguntar.mock.calls[0]![0]).toContain('servidor.example');
  });

  it.each(['', 'si', 'LEGAJO_PRUEBA', 'legajo', 'servidor.example'])(
    'con «%s», cancela',
    async (respuesta) => {
      expect(await confirmarLaBase(DE_INTERNET, responder(respuesta))).toBe(false);
    },
  );

  it('una base de esta computadora que no es la de siempre también pide confirmar', async () => {
    const otra = 'postgresql://ana:clave@127.0.0.1:5432/legajo_real';
    expect(await confirmarLaBase(otra, responder(''))).toBe(false);
  });
});
