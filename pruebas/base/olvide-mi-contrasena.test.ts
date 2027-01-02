import { describe, expect, it } from 'vitest';
import { PEDRO } from '@/datos-ficticios/ingreso';
import { correosGuardados } from '@/lib/correo/mandar';
import { correosDePrueba, enlaces, intentos, sesiones } from '@/lib/db/tablas';
import { nuevoId } from '@/lib/id';
import { ingresar } from '@/lib/ingreso/ingresar';
import { conLimite } from '@/lib/ingreso/limite';
import { cambiarConEnlace, pedirEnlace, sirveElEnlace } from '@/lib/ingreso/olvide';
import { CONTRASENA, instalacionConUsuarios, ponerElReloj } from './preparar';

const CORREO = 'pedro@ejemplo.com';
const NUEVA = 'mate río lámpara verde';
const MINUTO = 60_000;
const INICIO = new Date('2027-01-01T12:00:00Z').getTime();
const despuesDe = (minutos: number) => ponerElReloj(new Date(INICIO + minutos * MINUTO));

async function instalacion() {
  const todo = await instalacionConUsuarios();
  const { base, entorno, envio } = todo;
  const contexto = { base, entorno };
  return {
    ...todo,
    pedir: (correo = CORREO, pedido = nuevoId()) => pedirEnlace(correo, { ...contexto, pedido }),
    correos: () => correosGuardados(base),
    /** La clave que lleva el último enlace que se mandó. */
    ultima: async () =>
      new URL(
        /https:\S+\?clave=\S+/.exec((await correosGuardados(base))[0]!.texto)![0],
      ).searchParams.get('clave')!,
    sirve: (clave: string) => sirveElEnlace(clave, contexto),
    cambiar: (clave: string, contrasena = NUEVA) =>
      cambiarConEnlace({ clave, contrasena }, envio()),
    entrar: async (contrasena: string, ip?: string) =>
      (await ingresar({ correo: CORREO, contrasena }, envio(ip))).estado,
  };
}

describe('pedir el enlace', () => {
  it('le llega solo a un usuario, y lo que contesta es igual para todos', async () => {
    const { pedir, correos } = await instalacion();
    for (const correo of ['nadie@ejemplo.com', 'cualquier cosa', '']) {
      expect(await pedir(correo)).toBeUndefined();
    }
    expect(await correos()).toEqual([]);
    expect(await pedir(' Pedro@Ejemplo.com ')).toBeUndefined();
    expect(await correos()).toMatchObject([{ para: CORREO }]);
  });

  it('en la base queda solo su huella', async () => {
    const { base, pedir, ultima } = await instalacion();
    await pedir();
    const clave = await ultima();
    expect(clave.length).toBeGreaterThanOrEqual(43);
    const [guardado] = await base.select().from(enlaces);
    expect(guardado!.usuarioId).toBe(PEDRO.id);
    expect(JSON.stringify(guardado)).not.toContain(clave);
  });

  it('sirve solo el último, y el cuarto de una hora no sale', async () => {
    despuesDe(0);
    const { pedir, correos, ultima, sirve } = await instalacion();
    await pedir();
    const primero = await ultima();
    await pedir();
    await pedir();
    const tercero = await ultima();
    expect(await sirve(primero)).toBe(false);
    await pedir();
    expect(await correos()).toHaveLength(3);
    expect(await sirve(tercero)).toBe(true);

    despuesDe(60);
    await pedir();
    expect(await correos()).toHaveLength(4);
  });

  it('muchos a la vez no pasan de 3, y el mismo pedido sale una vez', async () => {
    const { pedir, correos } = await instalacion();
    const pedido = nuevoId();
    await Promise.all([1, 2, 3].map(() => pedir(CORREO, pedido)));
    expect(await correos()).toHaveLength(1);
    await Promise.all(Array.from({ length: 10 }, () => pedir()));
    expect(await correos()).toHaveLength(3);
  });

  it('los correos de prueba que se guardan son los últimos 50', async () => {
    const { base, pedir, correos } = await instalacion();
    await base.insert(correosDePrueba).values(
      Array.from({ length: 50 }, (_, i) => ({
        id: nuevoId(),
        cuando: new Date(INICIO - i * MINUTO),
        para: 'otro@ejemplo.com',
        asunto: `${i}`,
        texto: '',
      })),
    );
    despuesDe(1);
    await pedir();
    const quedan = await correos();
    expect(quedan).toHaveLength(50);
    expect(quedan[0]!.para).toBe(CORREO);
    expect(quedan.at(-1)!.asunto).toBe('48');
  });
});

describe('cambiar la contraseña con el enlace', () => {
  it('cierra todas las sesiones, queda anotado, y el enlace no sirve más', async () => {
    const { base, pedir, ultima, cambiar, sirve, entrar, lineas } = await instalacion();
    await entrar(CONTRASENA);
    await entrar(CONTRASENA);
    await pedir();
    const clave = await ultima();
    expect(await sirve(clave)).toBe(true);
    expect(await cambiar(clave)).toEqual({ estado: 'bien' });
    expect(await base.select().from(sesiones)).toEqual([]);
    expect((await lineas()).at(-1)).toMatchObject({
      accion: 'cambiar-contrasena-por-correo',
      usuarioNombre: 'Pedro Ejemplo',
    });

    expect(await sirve(clave)).toBe(false);
    expect(await cambiar(clave, 'otra frase cualquiera')).toEqual({ estado: 'no-sirve' });
    expect(await entrar(CONTRASENA)).toBe('mal');
    expect(await entrar(NUEVA)).toBe('bien');
  });

  it('usado dos veces a la vez, sirve una', async () => {
    const { pedir, ultima, cambiar, lineas } = await instalacion();
    await pedir();
    const clave = await ultima();
    const respuestas = await Promise.all([cambiar(clave), cambiar(clave, 'otra frase cualquiera')]);
    expect(respuestas.map(({ estado }) => estado).sort()).toEqual(['bien', 'no-sirve']);
    expect(await lineas()).toHaveLength(1);
  });

  it('a la hora vence', async () => {
    despuesDe(0);
    const { pedir, ultima, cambiar, sirve } = await instalacion();
    await pedir();
    const clave = await ultima();
    despuesDe(59);
    expect(await sirve(clave)).toBe(true);
    despuesDe(60);
    expect(await sirve(clave)).toBe(false);
    expect(await cambiar(clave)).toEqual({ estado: 'no-sirve' });
  });

  it('una contraseña que se rechaza no lo gasta', async () => {
    const { pedir, ultima, cambiar } = await instalacion();
    await pedir();
    const clave = await ultima();
    for (const mala of ['12345678', 'Consultora Ejemplo', 'Pedro2027!', 'corta']) {
      expect(await cambiar(clave, mala)).toEqual({
        estado: 'revisar',
        errores: { contrasena: expect.any(String) },
      });
    }
    expect(await cambiar(clave)).toEqual({ estado: 'bien' });
  });

  it('un enlace inventado no sirve', async () => {
    const { cambiar, sirve } = await instalacion();
    for (const clave of ['', 'a'.repeat(43), 'a'.repeat(100_000), "' or 1=1 --"]) {
      expect(await sirve(clave)).toBe(false);
      expect(await cambiar(clave)).toEqual({ estado: 'no-sirve' });
    }
  });

  it('a quien estaba frenado por 100 errores lo destraba en el momento', async () => {
    const { base, pedir, ultima, cambiar, entrar } = await instalacion();
    await Promise.all(
      Array.from({ length: 100 }, (_, i) =>
        conLimite(
          { pedido: nuevoId(), sobre: PEDRO.id, ip: `198.51.100.${i}` },
          { comprobar: async () => ({ buena: false }) },
          base,
        ),
      ),
    );
    expect(await entrar(CONTRASENA, '192.0.2.1')).toBe('espera');
    await pedir();
    await cambiar(await ultima());
    expect(await entrar(NUEVA, '192.0.2.1')).toBe('bien');
    // Los enlaces que ya se le mandaron se siguen contando.
    const quedan = await base.select().from(intentos);
    expect(quedan.filter(({ estado }) => estado === 'enlace')).toHaveLength(1);
  });
});
