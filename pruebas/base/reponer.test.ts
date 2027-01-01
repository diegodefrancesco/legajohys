import { sql } from 'drizzle-orm';
import { describe, expect, it, vi } from 'vitest';
import type { DatosFicticios } from '@/datos-ficticios';
import { actualizarLaBase } from '@/lib/db/actualizar';
import { reponerLosDatos } from '@/lib/db/reponer';
import { baseDescartable, cambiosDeEjemplo, ENTORNO_DE_PRUEBA } from './preparar';

const cambios = [{ tag: '0000_crear_ejemplo', when: 1000 }];
const confirmar = async () => true;

const empresas: DatosFicticios = {
  nombre: 'empresas',
  async cargar(base) {
    await base.execute(sql`insert into ejemplo values (1, 'Empresa Ejemplo SA')`);
  },
};
const agrupados: DatosFicticios = {
  nombre: 'agrupados',
  async cargar(base) {
    // Guarda dos cosas juntas, como lo hacen las funciones de la aplicación.
    await base.transaction(async (grupo) => {
      await grupo.execute(sql`insert into ejemplo values (1, 'Empresa Ejemplo SA')`);
      await grupo.execute(sql`insert into hija (ejemplo_id) values (1)`);
    });
  },
};
const conFalla: DatosFicticios = {
  nombre: 'con falla',
  async cargar(base) {
    await base.execute(sql`insert into ejemplo values (1, 'repetida')`);
  },
};

/** Una instalación al día, con datos cambiados y una tabla que depende de otra. */
async function instalacionUsada() {
  const { direccion, cliente } = await baseDescartable();
  await actualizarLaBase({ direccion, carpeta: cambiosDeEjemplo('version-1') });
  await cliente.query(`
    create table hija (id serial primary key, ejemplo_id integer references ejemplo (id));
    insert into ejemplo values (7, 'Otra Ejemplo SRL'), (8, 'Obra Ejemplo');
    insert into hija (ejemplo_id) values (7), (8);
  `);
  const foto = async () => ({
    ejemplo: (await cliente.query('select * from ejemplo order by id')).rows,
    hija: (await cliente.query('select * from hija order by id')).rows,
    cambios: (await cliente.query('select * from drizzle.__drizzle_migrations')).rows,
    proximo: (await cliente.query('select last_value, is_called from hija_id_seq')).rows,
  });
  return { cliente, foto, entorno: { ...ENTORNO_DE_PRUEBA, DATABASE_URL: direccion } };
}

describe('volver al estado inicial', () => {
  it('deja solo los datos ficticios, y repetirlo deja lo mismo', async () => {
    const { foto, entorno } = await instalacionUsada();
    const antes = await foto();

    expect(await reponerLosDatos({ entorno, confirmar, cambios, datos: [empresas] })).toBe(true);
    const primera = await foto();
    expect(primera.ejemplo).toEqual([{ id: 1, nombre: 'Empresa Ejemplo SA' }]);
    expect(primera.hija).toEqual([]);
    expect(primera.cambios).toEqual(antes.cambios);

    await reponerLosDatos({ entorno, confirmar, cambios, datos: [empresas] });
    expect(await foto()).toEqual(primera);
  });

  it.each([undefined, '', 'no', 'SI'])(
    'con la marca en «%s», se niega y no cambia nada',
    async (marca) => {
      const { foto, entorno } = await instalacionUsada();
      const antes = await foto();
      const preguntar = vi.fn(confirmar);
      await expect(
        reponerLosDatos({
          entorno: { ...entorno, INSTALACION_DE_PRUEBA: marca },
          confirmar: preguntar,
          cambios,
          datos: [empresas],
        }),
      ).rejects.toThrow('no está marcada como de prueba');
      expect(preguntar).not.toHaveBeenCalled();
      expect(await foto()).toEqual(antes);
    },
  );

  it('si no se confirma, no cambia nada', async () => {
    const { foto, entorno } = await instalacionUsada();
    const antes = await foto();
    const datos = [empresas];
    expect(await reponerLosDatos({ entorno, confirmar: async () => false, cambios, datos })).toBe(
      false,
    );
    expect(await foto()).toEqual(antes);
  });

  it.each([empresas, agrupados])(
    'si falla después de cargar los datos de «$nombre», queda como estaba',
    async (primero) => {
      const { foto, entorno } = await instalacionUsada();
      const antes = await foto();
      await expect(
        reponerLosDatos({ entorno, confirmar, cambios, datos: [primero, conFalla] }),
      ).rejects.toMatchObject({ cause: { code: '23505' } });
      expect(await foto()).toEqual(antes);
    },
  );

  it('carga un grupo que guarda varias cosas juntas', async () => {
    const { foto, entorno } = await instalacionUsada();
    await reponerLosDatos({ entorno, confirmar, cambios, datos: [agrupados] });
    expect(await foto()).toMatchObject({
      ejemplo: [{ id: 1, nombre: 'Empresa Ejemplo SA' }],
      hija: [{ id: 1, ejemplo_id: 1 }],
    });
  });

  it('si la base no está al día, no cambia nada', async () => {
    const { foto, entorno } = await instalacionUsada();
    const antes = await foto();
    const faltaUno = [...cambios, { tag: '0001_sumar_detalle', when: 2000 }];
    await expect(
      reponerLosDatos({ entorno, confirmar, cambios: faltaUno, datos: [empresas] }),
    ).rejects.toThrow('no está al día');
    expect(await foto()).toEqual(antes);
  });

  it('vacía también el registro de actividad, y después la base vuelve a negarse', async () => {
    const { direccion, cliente } = await baseDescartable();
    await actualizarLaBase({ direccion, carpeta: 'drizzle' });
    const entorno = { ...ENTORNO_DE_PRUEBA, DATABASE_URL: direccion };
    const cuantas = async () =>
      (await cliente.query('select count(*)::integer as n from actividad')).rows[0].n;
    await cliente.query(
      "insert into actividad (id, clase, accion, autor) values (gen_random_uuid(), 'acceso', 'ingresar', 'sistema')",
    );

    await expect(
      reponerLosDatos({ entorno: { DATABASE_URL: direccion }, confirmar }),
    ).rejects.toThrow('no está marcada como de prueba');
    expect(await cuantas()).toBe(1);

    expect(await reponerLosDatos({ entorno, confirmar, datos: [] })).toBe(true);
    expect(await cuantas()).toBe(0);

    expect(await reponerLosDatos({ entorno, confirmar })).toBe(true);
    const cargadas = await cuantas();
    expect(cargadas).toBeGreaterThan(0);
    await expect(cliente.query('truncate actividad')).rejects.toThrow('no se puede cambiar');
    expect(await cuantas()).toBe(cargadas);
  });
});
