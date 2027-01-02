import { describe, expect, it } from 'vitest';
import { sesiones } from '@/lib/db/tablas';
import { ingresar } from '@/lib/ingreso/ingresar';
import { leerSesion } from '@/lib/ingreso/sesiones';
import { CONTRASENA, conLaCookie, instalacionConUsuarios, ponerElReloj } from './preparar';

const HORA = 60 * 60_000;
const DIA = 24 * HORA;
const INICIO = new Date('2027-01-01T12:00:00Z').getTime();
const despuesDe = (tiempo: number) => ponerElReloj(new Date(INICIO + tiempo));

async function adentro({ queda = true } = {}) {
  despuesDe(0);
  const { base, entorno, envio } = await instalacionConUsuarios();
  const datos = { correo: 'pedro@ejemplo.com', contrasena: CONTRASENA, queda };
  const respuesta = await ingresar(datos, envio());
  if (respuesta.estado !== 'bien') throw new Error('No entró.');
  const headers = conLaCookie(respuesta.resultado);
  return {
    base,
    entrarDeNuevo: () => ingresar(datos, envio()),
    sigue: async () => (await leerSesion(headers, { base, entorno })) !== undefined,
    guardadas: () => base.select().from(sesiones),
  };
}

describe('cuánto dura una sesión', () => {
  it('sin uso, a los 6 días sigue y a los 7 no', async () => {
    const { sigue } = await adentro();
    despuesDe(7 * DIA + 1);
    expect(await sigue()).toBe(false);

    const otra = await adentro();
    despuesDe(6 * DIA);
    expect(await otra.sigue()).toBe(true);
    // Y usarla le da otros 7.
    despuesDe(12 * DIA);
    expect(await otra.sigue()).toBe(true);
  });

  it('si no se pidió que quede, sin uso dura 12 horas', async () => {
    const { sigue } = await adentro({ queda: false });
    despuesDe(12 * HORA + 1);
    expect(await sigue()).toBe(false);

    const otra = await adentro({ queda: false });
    despuesDe(11 * HORA);
    expect(await otra.sigue()).toBe(true);
    // Y usarla le da otras 12, y no 7 días.
    despuesDe(22 * HORA);
    expect(await otra.sigue()).toBe(true);
    despuesDe(34 * HORA + 1);
    expect(await otra.sigue()).toBe(false);
  });

  it('usada todos los días, a los 30 se termina', async () => {
    const { sigue } = await adentro();
    for (let dia = 1; dia < 30; dia += 1) {
      despuesDe(dia * DIA);
      expect(await sigue(), `día ${dia}`).toBe(true);
    }
    despuesDe(30 * DIA - 1);
    expect(await sigue()).toBe(true);
    despuesDe(30 * DIA);
    expect(await sigue()).toBe(false);
  });

  it('mirar pantallas seguidas no escribe en la base, y pasada la hora escribe una vez', async () => {
    const { sigue, guardadas } = await adentro();
    const [alEntrar] = await guardadas();
    for (const minutos of [1, 20, 59]) {
      despuesDe(minutos * 60_000);
      expect(await sigue()).toBe(true);
    }
    expect(await guardadas()).toEqual([alEntrar]);

    despuesDe(HORA);
    await Promise.all([sigue(), sigue(), sigue()]);
    const [despues] = await guardadas();
    expect(despues).toMatchObject({
      ultimoUso: new Date(INICIO + HORA),
      vence: new Date(INICIO + HORA + 7 * DIA),
      ingreso: new Date(INICIO),
    });
    despuesDe(HORA + 30 * 60_000);
    await sigue();
    expect(await guardadas()).toEqual([despues]);
  });

  it('las vencidas se borran cuando alguien ingresa', async () => {
    const { entrarDeNuevo, guardadas } = await adentro();
    despuesDe(8 * DIA);
    await entrarDeNuevo();
    const quedan = await guardadas();
    expect(quedan).toHaveLength(1);
    expect(quedan[0]!.ingreso).toEqual(new Date(INICIO + 8 * DIA));
  });
});
