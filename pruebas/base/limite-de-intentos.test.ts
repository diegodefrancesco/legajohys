import { describe, expect, it, vi } from 'vitest';
import { frenos, intentos } from '@/lib/db/tablas';
import { nuevoId } from '@/lib/id';
import { ingresar } from '@/lib/ingreso/ingresar';
import { conLimite, destrabar } from '@/lib/ingreso/limite';
import { CONTRASENA, instalacionAlDia, instalacionConUsuarios, ponerElReloj } from './preparar';

const MINUTO = 60_000;
const INICIO = new Date('2027-01-01T12:00:00Z').getTime();
const despuesDe = (minutos: number) => ponerElReloj(new Date(INICIO + minutos * MINUTO));

/** Una pantalla con una clave, sin lo que tarda calcularla. */
async function pantalla() {
  const { base } = await instalacionAlDia();
  const comprobar = vi.fn();
  const probar = (
    clave: 'buena' | 'mala',
    {
      ip = '203.0.113.10',
      sobre = 'pedro',
      pedido = nuevoId(),
      tarda = 0,
    }: { ip?: string | null; sobre?: string; pedido?: string; tarda?: number } = {},
  ) =>
    conLimite(
      { pedido, sobre, ip },
      {
        async comprobar() {
          comprobar();
          await new Promise((listo) => setTimeout(listo, tarda));
          return clave === 'buena' ? { buena: true, resultado: 'adentro' } : { buena: false };
        },
      },
      base,
    );
  const fallar = async (cuantos: number, opciones: Parameters<typeof probar>[1] = {}) => {
    for (let i = 0; i < cuantos; i += 1) await probar('mala', opciones);
  };
  return { base, comprobar, probar, fallar };
}

describe('los 5 errores de una conexión', () => {
  it('después de 5 espera 5 minutos, también con la buena, y las demás siguen', async () => {
    despuesDe(0);
    const { probar, fallar, comprobar } = await pantalla();
    await fallar(5);
    expect(comprobar).toHaveBeenCalledTimes(5);
    const espera = { estado: 'espera', hasta: new Date(INICIO + 5 * MINUTO) };
    expect(await probar('buena')).toEqual(espera);
    // Con cualquier usuario y en cualquier pantalla: lo que espera es la conexión.
    expect(await probar('buena', { sobre: 'primer-acceso' })).toEqual(espera);
    expect(comprobar).toHaveBeenCalledTimes(5);
    expect(await probar('buena', { ip: '198.51.100.24' })).toMatchObject({ estado: 'bien' });
  });

  it('seguir probando no la alarga, y al terminar hay otros 5', async () => {
    despuesDe(0);
    const { probar, fallar, comprobar } = await pantalla();
    await fallar(5);
    for (const minuto of [1, 3, 4.9]) {
      despuesDe(minuto);
      expect(await probar('mala')).toEqual({
        estado: 'espera',
        hasta: new Date(INICIO + 5 * MINUTO),
      });
    }
    despuesDe(5);
    await fallar(5);
    expect(comprobar).toHaveBeenCalledTimes(10);
    expect(await probar('buena')).toMatchObject({ estado: 'espera' });
  });

  it('300 intentos en una hora no comprueban más de 60', async () => {
    const { probar, comprobar } = await pantalla();
    for (let i = 0; i < 300; i += 1) {
      despuesDe(i / 5);
      await probar('mala', { sobre: `usuario ${i}` });
    }
    expect(comprobar.mock.calls.length).toBeLessThanOrEqual(60);
    expect(comprobar.mock.calls.length).toBeGreaterThan(40);
  });

  it('ingresar bien no pone la cuenta en cero', async () => {
    const { probar, fallar, comprobar } = await pantalla();
    await fallar(4);
    expect(await probar('buena', { sobre: 'marta' })).toMatchObject({ estado: 'bien' });
    await fallar(1);
    expect(await probar('mala')).toMatchObject({ estado: 'espera' });
    expect(comprobar).toHaveBeenCalledTimes(6);
  });

  it('de 60 a la vez se comprueban 5', async () => {
    const { probar, comprobar } = await pantalla();
    const respuestas = await Promise.all(
      Array.from({ length: 60 }, (_, i) => probar('mala', { sobre: `usuario ${i}`, tarda: 50 })),
    );
    expect(comprobar).toHaveBeenCalledTimes(5);
    expect(respuestas.filter(({ estado }) => estado === 'mal')).toHaveLength(5);
    expect(respuestas.filter(({ estado }) => estado === 'espera')).toHaveLength(55);
  });

  it('20 ingresos buenos a la vez desde una oficina entran todos', async () => {
    const { probar } = await pantalla();
    const respuestas = await Promise.all(
      Array.from({ length: 20 }, (_, i) => probar('buena', { sobre: `usuario ${i}`, tarda: 50 })),
    );
    expect(respuestas.filter(({ estado }) => estado !== 'bien')).toEqual([]);
  });

  it('una casa con IPv6 cuenta como una sola conexión', async () => {
    const { probar } = await pantalla();
    for (let i = 1; i <= 5; i += 1) await probar('mala', { ip: `2001:db8:1:2::${i}` });
    expect(await probar('buena', { ip: '2001:db8:1:2:ffff::9' })).toMatchObject({
      estado: 'espera',
    });
    expect(await probar('buena', { ip: '2001:db8:1:3::1' })).toMatchObject({ estado: 'bien' });
  });

  it('sin la IP nadie espera 5 minutos', async () => {
    const { base, probar, fallar } = await pantalla();
    await fallar(6, { ip: null });
    expect(await probar('buena', { ip: null })).toMatchObject({ estado: 'bien' });
    expect(await base.select().from(frenos)).toEqual([]);
  });
});

describe('los 100 errores sobre un usuario', () => {
  const desdeMuchas = async (
    fallar: Awaited<ReturnType<typeof pantalla>>['fallar'],
    cuantos: number,
    sobre = 'pedro',
  ) => {
    await Promise.all(
      Array.from({ length: cuantos }, (_, i) => fallar(1, { ip: `198.51.100.${i}`, sobre })),
    );
  };

  it('frenan a cualquiera que quiera entrar con él, hasta que pasa la hora', async () => {
    despuesDe(0);
    const { base, probar, fallar } = await pantalla();
    await desdeMuchas(fallar, 1);
    despuesDe(10);
    await desdeMuchas(fallar, 98);
    expect(await probar('buena')).toMatchObject({ estado: 'bien' });
    await desdeMuchas(fallar, 1);

    expect(await probar('buena')).toEqual({
      estado: 'espera',
      hasta: new Date(INICIO + 60 * MINUTO),
    });
    expect(await probar('buena', { sobre: 'marta' })).toMatchObject({ estado: 'bien' });
    // Con 99 en la última hora, se puede otra vez.
    despuesDe(60);
    expect(await probar('buena')).toMatchObject({ estado: 'bien' });
    expect((await base.select().from(intentos)).length).toBeLessThan(110);
  });

  it('a la vez no pasan más que los permitidos, y no se pierde ninguno', async () => {
    const { base, probar, fallar, comprobar } = await pantalla();
    await desdeMuchas(fallar, 90);
    comprobar.mockClear();
    await Promise.all(
      Array.from({ length: 40 }, (_, i) => probar('mala', { ip: `192.0.2.${i}`, tarda: 20 })),
    );
    expect(comprobar).toHaveBeenCalledTimes(10);
    const errores = (await base.select().from(intentos)).filter(({ estado }) => estado === 'error');
    expect(errores).toHaveLength(100);
  });

  it('se puede destrabar en el momento, y a los demás no los toca', async () => {
    const { base, probar, fallar } = await pantalla();
    await desdeMuchas(fallar, 100);
    await fallar(1, { sobre: 'marta', ip: null });
    await destrabar(base, 'pedro');
    expect(await probar('buena', { ip: '192.0.2.1' })).toMatchObject({ estado: 'bien' });
    expect((await base.select().from(intentos)).some(({ sobre }) => sobre === 'marta')).toBe(true);
  });
});

describe('la cuenta', () => {
  it('una falla no es un error, y el mismo pedido puede volver a probar', async () => {
    const { base, probar } = await pantalla();
    const pedido = nuevoId();
    await expect(
      conLimite(
        { pedido, sobre: 'pedro', ip: '203.0.113.10' },
        { comprobar: () => Promise.reject(new Error('se cortó')) },
        base,
      ),
    ).rejects.toThrow('se cortó');
    expect(await base.select().from(frenos)).toEqual([]);
    expect(await probar('buena', { pedido })).toMatchObject({ estado: 'bien' });
  });

  it('un intento que quedó por la mitad no ocupa el lugar para siempre', async () => {
    despuesDe(0);
    const { base, probar } = await pantalla();
    await base.insert(intentos).values(
      Array.from({ length: 5 }, () => ({
        pedido: nuevoId(),
        sobre: 'pedro',
        conexion: '203.0.113.10',
        cuando: new Date(INICIO),
        estado: 'probando' as const,
      })),
    );
    despuesDe(2);
    expect(await probar('buena')).toMatchObject({ estado: 'bien' });
  });

  it('lo viejo se borra solo', async () => {
    despuesDe(0);
    const { base, probar, fallar } = await pantalla();
    await fallar(5);
    despuesDe(61);
    await probar('buena', { ip: '198.51.100.24' });
    expect(await base.select().from(intentos)).toHaveLength(1);
    expect(await base.select().from(frenos)).toEqual([]);
  });
});

describe('los límites en el ingreso', () => {
  it('se comporta igual con un correo que no existe, y no guarda ninguno', async () => {
    const { base, envio } = await instalacionConUsuarios();
    const probar = async (correo: string, red: string) => {
      const estados = [];
      for (let i = 0; i < 6; i += 1) {
        const contrasena = i === 5 ? CONTRASENA : 'otra cosa distinta';
        estados.push((await ingresar({ correo, contrasena }, envio(red))).estado);
      }
      return estados;
    };
    const conUsuario = await probar('pedro@ejemplo.com', '203.0.113.1');
    expect(conUsuario).toEqual(['mal', 'mal', 'mal', 'mal', 'mal', 'espera']);
    expect(await probar('inventado@ejemplo.com', '203.0.113.2')).toEqual(conUsuario);
    const guardado = JSON.stringify(await base.select().from(intentos));
    expect(guardado).not.toContain('@');
    expect(guardado).not.toContain('inventado');
  });
});
