import { describe, expect, it } from 'vitest';
import { claves, configuracion, intentos, sesiones, usuarios } from '@/lib/db/tablas';
import { nuevoId } from '@/lib/id';
import { crearLaInstalacion, type DatosDelPrimero } from '@/lib/ingreso/primer-acceso';
import { leerSesion } from '@/lib/ingreso/sesiones';
import { conLaCookie, ENTORNO_DE_PRUEBA, instalacionAlDia } from './preparar';

const DATOS: DatosDelPrimero = {
  clave: ENTORNO_DE_PRUEBA.CRON_SECRET,
  nombre: 'Marta',
  apellido: 'Ejemplo',
  correo: 'Marta@Ejemplo.com ',
  contrasena: 'mate río lámpara verde',
  consultora: 'Consultora Ejemplo',
};
const VACIOS = { nombre: '', apellido: ' ', correo: '', contrasena: '', consultora: '\n' };

async function instalacionNueva() {
  const { base } = await instalacionAlDia();
  const entorno = { ...ENTORNO_DE_PRUEBA, ENCABEZADO_IP: 'x-ip' };
  const crear = (cambio: Partial<DatosDelPrimero> = {}, ip = '203.0.113.10') =>
    crearLaInstalacion(
      { ...DATOS, ...cambio },
      {
        pedido: nuevoId(),
        origen: { ip, navegador: 'Chrome', sistema: 'Windows' },
        base,
        entorno,
      },
    );
  const nada = async () => {
    for (const tabla of [usuarios, claves, sesiones, configuracion]) {
      expect(await base.select().from(tabla)).toEqual([]);
    }
  };
  return { base, entorno, crear, nada };
}

describe('el primer acceso', () => {
  it('con la clave crea el propietario y la consultora, y lo deja adentro', async () => {
    const { base, entorno, crear } = await instalacionNueva();
    const respuesta = await crear({ nombre: '  Marta \n Inés ' });
    if (respuesta.estado !== 'bien') throw new Error(respuesta.estado);
    const yo = await leerSesion(conLaCookie(respuesta.resultado), { base, entorno });
    expect(yo!.usuario).toMatchObject({
      nombre: 'Marta Inés',
      apellido: 'Ejemplo',
      correo: 'marta@ejemplo.com',
      rol: 'propietario',
    });
    expect(await base.select().from(configuracion)).toMatchObject([
      { consultora: 'Consultora Ejemplo' },
    ]);
    // Desde ahí no existe más, tampoco con la clave buena.
    expect(await crear({ correo: 'otra@ejemplo.com' })).toEqual({ estado: 'cerrado' });
    expect(await crear({ clave: 'cualquiera' })).toEqual({ estado: 'cerrado' });
    expect(await base.select().from(usuarios)).toHaveLength(1);
  });

  it('con la clave equivocada no crea nada, ni dice nada de lo demás', async () => {
    const { crear, nada } = await instalacionNueva();
    expect(await crear({ clave: 'cualquiera' })).toEqual({ estado: 'mal' });
    expect(await crear({ ...VACIOS, clave: `${DATOS.clave}x` })).toEqual({ estado: 'mal' });
    expect(await crear({ ...VACIOS, clave: ' ' })).toEqual({
      estado: 'revisar',
      errores: { clave: expect.any(String) },
    });
    await nada();
  });

  it('un dato que falta lo dice al lado de su campo, y no cuenta como error de la clave', async () => {
    const { base, crear, nada } = await instalacionNueva();
    for (let i = 0; i < 7; i += 1) {
      const respuesta = await crear(VACIOS);
      expect(respuesta.estado).toBe('revisar');
      expect(Object.keys((respuesta as { errores: object }).errores).sort()).toEqual(
        Object.keys(VACIOS).sort(),
      );
    }
    for (const [campo, valor] of [
      ['nombre', 'a'.repeat(101)],
      ['correo', 'marta'],
      ['contrasena', 'Marta2027!'],
      ['contrasena', 'consultora ejemplo'],
    ] as const) {
      expect(await crear({ [campo]: valor })).toEqual({
        estado: 'revisar',
        errores: { [campo]: expect.any(String) },
      });
    }
    await nada();
    const errores = (await base.select().from(intentos)).filter(({ estado }) => estado === 'error');
    expect(errores).toEqual([]);
  });

  it('20 a la vez dejan un solo propietario', async () => {
    const { base, crear } = await instalacionNueva();
    const respuestas = await Promise.all(
      Array.from({ length: 20 }, (_, i) =>
        crear({ correo: `persona${i}@ejemplo.com` }, `198.51.100.${i}`),
      ),
    );
    expect(respuestas.filter(({ estado }) => estado === 'bien')).toHaveLength(1);
    expect(respuestas.filter(({ estado }) => estado === 'cerrado')).toHaveLength(19);
    expect(await base.select().from(usuarios)).toHaveLength(1);
    expect(await base.select().from(configuracion)).toHaveLength(1);
  });

  it('los errores se cuentan sobre la pantalla, vengan de donde vengan', async () => {
    const { crear, nada } = await instalacionNueva();
    await Promise.all(
      Array.from({ length: 100 }, (_, i) => crear({ clave: 'mala' }, `198.51.100.${i}`)),
    );
    expect(await crear({}, '203.0.113.99')).toMatchObject({ estado: 'espera' });
    await nada();
  });
});
