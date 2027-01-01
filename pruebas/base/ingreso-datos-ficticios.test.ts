import { describe, expect, it, vi } from 'vitest';
import { reponerLosDatos } from '@/lib/db/reponer';
import { claves, configuracion, sesiones, usuarios } from '@/lib/db/tablas';
import { abrirSesion } from '@/lib/ingreso/herramienta';
import { ENTORNO_DE_PRUEBA, instalacionAlDia } from './preparar';

describe('la consultora y los usuarios ficticios', () => {
  it('reponer dos veces deja lo mismo y cierra las sesiones', async () => {
    const { direccion, base } = await instalacionAlDia();
    const entorno = { ...ENTORNO_DE_PRUEBA, DATABASE_URL: direccion };
    const reponer = () => reponerLosDatos({ entorno, confirmar: async () => true });
    const entrar = (correo: string) =>
      abrirSesion(base, { correo, contrasena: entorno.CLAVE_DE_LOS_FICTICIOS }, { entorno });
    const foto = async () => ({
      configuracion: await base.select().from(configuracion),
      usuarios: await base.select().from(usuarios).orderBy(usuarios.id),
    });

    await reponer();
    const primera = await foto();
    expect(primera.configuracion).toEqual([{ unica: true, consultora: 'Consultora Ejemplo' }]);
    expect(primera.usuarios.map(({ nombre, rol }) => `${nombre}: ${rol}`)).toEqual([
      'Marta: propietario',
      'Ana: propietario',
      'Pedro: colaborador',
      'Carla: colaborador',
    ]);
    for (const { correo } of primera.usuarios) expect(await entrar(correo)).toBeDefined();
    expect(await base.select().from(sesiones)).toHaveLength(4);
    const guardadas = JSON.stringify(await base.select().from(claves));
    expect(guardadas).not.toContain(entorno.CLAVE_DE_LOS_FICTICIOS);

    await reponer();
    expect(await foto()).toEqual(primera);
    expect(await base.select().from(sesiones)).toEqual([]);
    expect(await entrar('pedro@ejemplo.com')).toBeDefined();
  });

  it.each([undefined, '', '  ', '12345678'])(
    'con la contraseña en «%s» no corre y no toca nada',
    async (CLAVE_DE_LOS_FICTICIOS) => {
      const { direccion, base } = await instalacionAlDia();
      await base.insert(configuracion).values({ consultora: 'Otra Ejemplo' });
      const confirmar = vi.fn(async () => true);
      const entorno = { ...ENTORNO_DE_PRUEBA, DATABASE_URL: direccion, CLAVE_DE_LOS_FICTICIOS };
      await expect(reponerLosDatos({ entorno, confirmar })).rejects.toThrow(
        'CLAVE_DE_LOS_FICTICIOS',
      );
      expect(confirmar).not.toHaveBeenCalled();
      expect(await base.select().from(configuracion)).toMatchObject([
        { consultora: 'Otra Ejemplo' },
      ]);
    },
  );
});
