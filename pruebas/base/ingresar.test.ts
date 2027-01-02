import { sql } from 'drizzle-orm';
import { describe, expect, it, vi } from 'vitest';
import { intentos, sesiones } from '@/lib/db/tablas';
import { drizzle } from 'drizzle-orm/node-postgres';
import { crearPool } from '@/lib/db/conexion';
import { ingresar } from '@/lib/ingreso/ingresar';
import { cerrarSesion, cerrarSesiones, leerSesion } from '@/lib/ingreso/sesiones';
import { CONTRASENA, conLaCookie, instalacionConUsuarios } from './preparar';

// El cálculo de la contraseña, para contar cuántas veces se hace.
const calculos = vi.hoisted(() => ({ cuantos: 0 }));
vi.mock('better-auth/crypto', async (original) => {
  const crypto = await original<typeof import('better-auth/crypto')>();
  const contar =
    <P extends unknown[], R>(hacer: (...datos: P) => R) =>
    (...datos: P) => {
      calculos.cuantos += 1;
      return hacer(...datos);
    };
  return {
    ...crypto,
    hashPassword: contar(crypto.hashPassword),
    verifyPassword: contar(crypto.verifyPassword),
  };
});

const MARTA = { correo: 'marta@ejemplo.com', contrasena: CONTRASENA };

async function adentro(
  datos: Parameters<typeof ingresar>[0],
  contexto: Parameters<typeof ingresar>[1],
) {
  const respuesta = await ingresar(datos, contexto);
  if (respuesta.estado !== 'bien') throw new Error(`No entró: ${respuesta.estado}`);
  return respuesta.resultado;
}

describe('ingresar', () => {
  it('el navegador la recuerda 30 días solo si se pidió que quede', async () => {
    const { envio } = await instalacionConUsuarios();
    const sin = await adentro(MARTA, envio());
    expect(sin.opciones).not.toHaveProperty('maxAge');
    const con = await adentro({ ...MARTA, queda: true }, envio());
    expect(con.opciones).toMatchObject({ maxAge: 30 * 24 * 60 * 60 });
  });

  it('entra con mayúsculas y espacios en el correo, y queda anotado', async () => {
    const { base, entorno, envio, lineas } = await instalacionConUsuarios();
    const cookie = await adentro({ ...MARTA, correo: '  Marta@EJEMPLO.com ' }, envio());
    expect(cookie).toMatchObject({
      nombre: '__Host-sesion',
      opciones: {
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
        path: '/',
      },
    });

    const yo = await leerSesion(conLaCookie(cookie), { base, entorno });
    expect(yo).toMatchObject({
      usuario: { nombre: 'Marta', apellido: 'Ejemplo', correo: MARTA.correo, rol: 'propietario' },
      quien: { autor: 'usuario', nombre: 'Marta Ejemplo' },
      origen: { ip: '203.0.113.10' },
    });
    expect(await lineas()).toMatchObject([
      { accion: 'ingresar', usuarioNombre: 'Marta Ejemplo', ip: '203.0.113.10' },
    ]);
    // De la sesión se guarda el aparato, resumido.
    expect(await base.select().from(sesiones)).toMatchObject([
      { ip: '203.0.113.10', aparato: 'Chrome en Android' },
    ]);
  });

  it('un correo que no existe y una contraseña equivocada dan lo mismo, con el mismo cálculo', async () => {
    const { base, envio } = await instalacionConUsuarios();
    const probar = async (datos: typeof MARTA) => {
      calculos.cuantos = 0;
      return { respuesta: await ingresar(datos, envio()), calculos: calculos.cuantos };
    };
    const equivocada = await probar({ ...MARTA, contrasena: 'otra cosa distinta' });
    const inventado = await probar({ ...MARTA, correo: 'nadie@ejemplo.com' });
    expect(equivocada).toEqual({ respuesta: { estado: 'mal' }, calculos: 1 });
    expect(inventado).toEqual(equivocada);
    expect(await base.select().from(sesiones)).toEqual([]);
  });

  it('lo mal escrito no se comprueba ni cuenta como error', async () => {
    const { base, envio } = await instalacionConUsuarios();
    calculos.cuantos = 0;
    for (const [datos, campo] of [
      [{ ...MARTA, correo: '' }, 'correo'],
      [{ ...MARTA, correo: 'marta' }, 'correo'],
      [{ ...MARTA, correo: `${'a'.repeat(1_000_000)}@ejemplo.com` }, 'correo'],
      [{ ...MARTA, contrasena: '' }, 'contrasena'],
      [{ ...MARTA, contrasena: 'a'.repeat(1_000_000) }, 'contrasena'],
    ] as const) {
      const respuesta = await ingresar(datos, envio());
      expect(respuesta).toEqual({ estado: 'revisar', errores: { [campo]: expect.any(String) } });
    }
    expect(calculos.cuantos).toBe(0);
    expect(await base.select().from(intentos)).toEqual([]);
  });

  it('si no se puede anotar, no queda la sesión ni cuenta como error', async () => {
    const { base, envio } = await instalacionConUsuarios();
    await base.execute(
      sql`alter table actividad add constraint falla check (accion <> 'ingresar')`,
    );
    await expect(ingresar(MARTA, envio())).rejects.toThrow('No se pudo anotar');
    expect(await base.select().from(sesiones)).toEqual([]);
    expect(await base.select().from(intentos)).toEqual([]);

    await base.execute(sql`alter table actividad drop constraint falla`);
    expect(await ingresar(MARTA, envio())).toMatchObject({ estado: 'bien' });
  });

  it('el mismo pedido, a la vez o después, deja un solo ingreso y un solo error', async () => {
    const { base, envio, lineas } = await instalacionConUsuarios();
    const uno = envio();
    const respuestas = await Promise.all([1, 2, 3].map(() => ingresar(MARTA, uno)));
    respuestas.push(await ingresar(MARTA, uno));
    expect(respuestas.map(({ estado }) => estado).sort()).toEqual([
      'bien',
      'repetido',
      'repetido',
      'repetido',
    ]);
    expect(await lineas()).toHaveLength(1);
    expect(await base.select().from(sesiones)).toHaveLength(1);

    const otro = envio();
    const mala = { ...MARTA, contrasena: 'otra cosa distinta' };
    expect(await ingresar(mala, otro)).toEqual({ estado: 'mal' });
    calculos.cuantos = 0;
    // Aunque cambie la contraseña: si no, serviría para probar sin que cuente.
    expect(await ingresar(MARTA, otro)).toEqual({ estado: 'mal' });
    expect(calculos.cuantos).toBe(0);
    expect(await lineas()).toHaveLength(2);
  });

  it('una sesión cerrada no sirve más, aunque se haya guardado su cookie', async () => {
    const { base, entorno, envio } = await instalacionConUsuarios();
    const leer = async (cookie: Parameters<typeof conLaCookie>[0]) =>
      leerSesion(conLaCookie(cookie), { base, entorno });
    const celular = await adentro(MARTA, envio());
    const oficina = await adentro(MARTA, envio());
    const casa = await adentro(MARTA, envio());
    const pedro = await adentro({ ...MARTA, correo: 'pedro@ejemplo.com' }, envio());

    await cerrarSesion((await leer(celular))!.sesion, base);
    expect(await leer(celular)).toBeUndefined();

    const { usuario, sesion } = (await leer(oficina))!;
    await cerrarSesiones(usuario.id, { menos: sesion }, base);
    expect(await leer(casa)).toBeUndefined();
    expect(await leer(oficina)).toBeDefined();
    await cerrarSesiones(usuario.id, {}, base);
    expect(await leer(oficina)).toBeUndefined();
    expect(await leer(pedro)).toBeDefined();
  });

  it('una cookie inventada o cambiada no entra', async () => {
    const { base, entorno, envio } = await instalacionConUsuarios();
    const cookie = await adentro(MARTA, envio());
    const [token] = cookie.valor.split('.');
    for (const valor of ['', 'cualquiera', `${token}`, `${token}.firma`, `otro${cookie.valor}`]) {
      const headers = conLaCookie({ ...cookie, valor });
      expect(await leerSesion(headers, { base, entorno }), valor).toBeUndefined();
    }
    const otra = { ...entorno, BETTER_AUTH_SECRET: 'otra-clave-de-las-pruebas-de-32-letras' };
    expect(await leerSesion(conLaCookie(cookie), { base, entorno: otra })).toBeUndefined();
  });

  it('con la base caída falla, sin decir con qué datos', async () => {
    const { envio, entorno } = await instalacionConUsuarios();
    const caida = drizzle(crearPool('postgresql://ana:clave@127.0.0.1:1/base'));
    const error = await ingresar(MARTA, { ...envio(), base: caida }).catch((uno: unknown) => uno);
    expect(String(error)).toContain('Falló una operación del ingreso');
    const sesion = leerSesion(conLaCookie({ nombre: '__Host-sesion', valor: 'a.b' }), {
      base: caida,
      entorno,
    });
    // La cookie está mal firmada: ni llega a preguntar.
    expect(await sesion).toBeUndefined();
  });
});
