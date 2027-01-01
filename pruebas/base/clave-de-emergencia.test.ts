import { describe, expect, it } from 'vitest';
import { MARTA } from '@/datos-ficticios/ingreso';
import { emergenciasUsadas, intentos, sesiones } from '@/lib/db/tablas';
import { nuevoId } from '@/lib/id';
import { type DatosDeEmergencia, entrarConEmergencia } from '@/lib/ingreso/emergencia';
import { ingresar } from '@/lib/ingreso/ingresar';
import { conLimite } from '@/lib/ingreso/limite';
import { leerSesion } from '@/lib/ingreso/sesiones';
import { CONTRASENA, conLaCookie, instalacionConUsuarios } from './preparar';

const CLAVE = 'emergencia-de-las-pruebas-1';
const NUEVA = 'mate río lámpara verde';

async function instalacion() {
  const todo = await instalacionConUsuarios();
  const { envio, entorno, base } = todo;
  return {
    ...todo,
    usar: (
      cambio: Partial<DatosDeEmergencia> = {},
      { puesta = CLAVE, ip }: { puesta?: string; ip?: string } = {},
    ) =>
      entrarConEmergencia(
        { correo: 'marta@ejemplo.com', clave: puesta, contrasena: NUEVA, ...cambio },
        { ...envio(ip), entorno: { ...entorno, CLAVE_DE_EMERGENCIA: puesta } },
      ),
    usadas: () => base.select().from(emergenciasUsadas),
  };
}

describe('la clave de emergencia', () => {
  it('entra, cierra las otras sesiones, queda anotada, y no se puede leer', async () => {
    const { base, entorno, envio, usar, usadas, lineas } = await instalacion();
    await ingresar({ correo: 'marta@ejemplo.com', contrasena: CONTRASENA }, envio());
    const respuesta = await usar();
    if (respuesta.estado !== 'bien') throw new Error(respuesta.estado);
    const yo = await leerSesion(conLaCookie(respuesta.resultado), { base, entorno });
    expect(yo!.usuario.id).toBe(MARTA.id);
    expect(await base.select().from(sesiones)).toMatchObject([{ id: yo!.sesion }]);
    expect((await lineas()).at(-1)).toMatchObject({
      accion: 'entrar-con-emergencia',
      clase: 'acceso',
      usuarioNombre: 'Marta Ejemplo',
    });
    expect(JSON.stringify(await usadas())).not.toContain(CLAVE);
    const con = async (contrasena: string) =>
      (await ingresar({ correo: 'marta@ejemplo.com', contrasena }, envio())).estado;
    expect(await con(CONTRASENA)).toBe('mal');
    expect(await con(NUEVA)).toBe('bien');
  });

  it('cada una sirve una sola vez, también si se la usa dos veces juntas', async () => {
    const { usar, usadas } = await instalacion();
    const dos = await Promise.all([usar(), usar({ correo: 'ana@ejemplo.com' })]);
    expect(dos.map(({ estado }) => estado).sort()).toEqual(['bien', 'mal']);
    expect(await usar()).toEqual({ estado: 'mal' });
    expect(await usar({}, { puesta: 'emergencia-de-las-pruebas-2' })).toMatchObject({
      estado: 'bien',
    });
    expect(await usadas()).toHaveLength(2);
  });

  it('con un colaborador, un correo de nadie o una clave mala dice lo mismo, y no la gasta', async () => {
    const { usar, usadas } = await instalacion();
    for (const cambio of [
      { correo: 'pedro@ejemplo.com' },
      { correo: 'nadie@ejemplo.com' },
      { clave: 'otra-clave-cualquiera' },
      // Tampoco cuenta que la contraseña nueva no sirve.
      { clave: 'otra-clave-cualquiera', contrasena: '12345678' },
    ]) {
      expect(await usar(cambio)).toEqual({ estado: 'mal' });
    }
    expect(await usadas()).toEqual([]);
    expect(await usar()).toMatchObject({ estado: 'bien' });
  });

  it('una contraseña nueva que se rechaza no la gasta', async () => {
    const { usar, usadas } = await instalacion();
    expect(await usar({ contrasena: 'Marta2027!' })).toEqual({
      estado: 'revisar',
      errores: { contrasena: expect.any(String) },
    });
    expect(await usadas()).toEqual([]);
    expect(await usar()).toMatchObject({ estado: 'bien' });
  });

  it('sin la variable, o con una muy corta, no existe', async () => {
    const { usar } = await instalacion();
    for (const puesta of ['', '   ', 'a'.repeat(19)]) {
      expect(await usar({}, { puesta })).toEqual({ estado: 'no-existe' });
    }
  });

  it('los errores se cuentan sobre la pantalla, y quien estaba frenado queda destrabado', async () => {
    const { base, envio, usar } = await instalacion();
    const frenar = (sobre: string) =>
      Promise.all(
        Array.from({ length: 100 }, (_, i) =>
          conLimite(
            { pedido: nuevoId(), sobre, ip: `198.51.100.${i}` },
            { comprobar: async () => ({ buena: false }) },
            base,
          ),
        ),
      );
    await frenar(MARTA.id);
    const datos = { correo: 'marta@ejemplo.com', contrasena: NUEVA };
    expect(await ingresar(datos, envio())).toMatchObject({ estado: 'espera' });
    expect(await usar()).toMatchObject({ estado: 'bien' });
    expect(await ingresar(datos, envio())).toMatchObject({ estado: 'bien' });

    await usar({ clave: 'otra-clave-cualquiera' });
    const errores = (await base.select().from(intentos)).filter(({ estado }) => estado === 'error');
    expect(errores).toMatchObject([{ sobre: 'clave-de-emergencia' }]);
    await frenar('clave-de-emergencia');
    expect(
      await usar({}, { puesta: 'emergencia-de-las-pruebas-3', ip: '192.0.2.1' }),
    ).toMatchObject({ estado: 'espera' });
  });
});
