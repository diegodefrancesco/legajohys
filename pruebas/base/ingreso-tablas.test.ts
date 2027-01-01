import { describe, expect, it } from 'vitest';
import { configuracion, sesiones, usuarios } from '@/lib/db/tablas';
import { nuevoId } from '@/lib/id';
import { instalacionAlDia } from './preparar';

const marta = () => ({
  id: nuevoId(),
  nombre: 'Marta',
  apellido: 'Ejemplo',
  correo: 'marta@ejemplo.com',
  rol: 'propietario' as const,
});

describe('las tablas del ingreso', () => {
  it('la base no acepta un usuario repetido ni mal cargado', async () => {
    const { base } = await instalacionAlDia();
    await base.insert(usuarios).values(marta());
    const rechaza = (cambio: object, regla: string) =>
      expect(
        base.insert(usuarios).values({ ...marta(), correo: 'otra@ejemplo.com', ...cambio }),
      ).rejects.toMatchObject({ cause: { constraint: regla } });

    await rechaza({ correo: 'marta@ejemplo.com' }, 'usuarios_correo_sin_repetir');
    await rechaza({ correo: 'Otra@ejemplo.com' }, 'usuarios_correo');
    await rechaza({ correo: ' otra@ejemplo.com' }, 'usuarios_correo');
    await rechaza({ rol: 'administrador' }, 'usuarios_rol');
    await rechaza({ nombre: '' }, 'usuarios_nombre');
    await rechaza({ nombre: 'a'.repeat(101) }, 'usuarios_nombre');
    await rechaza({ apellido: ' Ejemplo ' }, 'usuarios_apellido');
    expect(await base.select().from(usuarios)).toHaveLength(1);
  });

  it('hay una sola configuración', async () => {
    const { base } = await instalacionAlDia();
    await base.insert(configuracion).values({ consultora: 'Consultora Ejemplo' });
    await expect(
      base.insert(configuracion).values({ consultora: 'Otra Ejemplo' }),
    ).rejects.toMatchObject({ cause: { code: '23505' } });
    await expect(
      base.insert(configuracion).values({ unica: false, consultora: 'Otra Ejemplo' }),
    ).rejects.toMatchObject({ cause: { constraint: 'configuracion_una_sola' } });
  });

  it('ninguna sesión puede durar más de 30 días', async () => {
    const { base } = await instalacionAlDia();
    const usuario = marta();
    await base.insert(usuarios).values(usuario);
    const ingreso = new Date('2027-01-01T12:00:00Z');
    const sesion = (vence: string) => ({
      id: nuevoId(),
      usuarioId: usuario.id,
      token: nuevoId(),
      ingreso,
      ultimoUso: ingreso,
      vence: new Date(vence),
    });
    await base.insert(sesiones).values(sesion('2027-01-31T12:00:00Z'));
    await expect(
      base.insert(sesiones).values(sesion('2027-01-31T12:00:01Z')),
    ).rejects.toMatchObject({ cause: { constraint: 'sesiones_vence' } });
  });
});
