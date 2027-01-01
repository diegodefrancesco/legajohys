import type { Client } from 'pg';
import { describe, expect, it } from 'vitest';
import { instalacionAlDia } from './preparar';

const ID = '01900000-0000-7000-8000-000000000001';
const SE_NIEGA = { code: '23001' };

/** Suma una entrada directo en la base. */
async function sumar(cliente: Client, otros: Record<string, unknown> = {}): Promise<void> {
  const fila = {
    id: ID,
    clase: 'acceso',
    accion: 'ingresar',
    autor: 'sistema',
    ip: '203.0.113.10',
    navegador: 'Chrome',
    sistema: 'Windows',
    ...otros,
  };
  const columnas = Object.keys(fila);
  await cliente.query(
    `insert into actividad (${columnas.join(', ')}) values (${columnas.map((_, i) => `$${i + 1}`).join(', ')})`,
    Object.values(fila),
  );
}

const haceMeses = (meses: number) => {
  const momento = new Date();
  momento.setUTCMonth(momento.getUTCMonth() - meses);
  return momento;
};
const LIMPIAR = 'ip = null, navegador = null, sistema = null, limpiada_el = now()';
const SUMAR = 'intentos = intentos + 1, ultimo_intento = now()';

describe('la base se niega a tocar una entrada', () => {
  it('no deja editar ningún dato, ni borrarla, ni vaciar la tabla', async () => {
    const { cliente } = await instalacionAlDia();
    await sumar(cliente);
    const antes = (await cliente.query('select * from actividad')).rows;
    const { rows: columnas } = await cliente.query<{ nombre: string; tipo: string }>(`
      select column_name as nombre, udt_name as tipo from information_schema.columns
      where table_name = 'actividad'`);
    expect(columnas.length).toBeGreaterThan(20);
    const VALORES: Record<string, string> = {
      uuid: "'01900000-0000-7000-8000-000000000009'",
      text: "'otro'",
      timestamptz: "now() - interval '1 day'",
      jsonb: "'[]'",
      bool: 'true',
      inet: "'192.0.2.1'",
      int4: '7',
      int2: '7',
    };
    for (const { nombre, tipo } of columnas) {
      await expect(
        cliente.query(`update actividad set ${nombre} = ${VALORES[tipo]}`),
        nombre,
      ).rejects.toMatchObject(SE_NIEGA);
    }
    for (const orden of [
      'update actividad set accion = accion',
      'delete from actividad',
      'truncate actividad',
      `insert into actividad (id, clase, accion, autor) values ('${ID}', 'acceso', 'otra', 'sistema')
       on conflict (id) do update set accion = 'otra'`,
    ]) {
      await expect(cliente.query(orden), orden).rejects.toMatchObject(SE_NIEGA);
    }
    expect((await cliente.query('select * from actividad')).rows).toEqual(antes);
  });

  it('de una entrada vieja deja hacer solo la limpieza, entera y una vez', async () => {
    const { cliente } = await instalacionAlDia();
    await sumar(cliente, { cuando: haceMeses(13) });
    for (const cambio of [
      'ip = null',
      'ip = null, navegador = null, sistema = null',
      'ip = null, navegador = null, limpiada_el = now()',
      `${LIMPIAR}, accion = 'otra'`,
      "ip = null, navegador = null, sistema = null, limpiada_el = now() - interval '1 day'",
      'limpiada_el = now()',
    ]) {
      await expect(cliente.query(`update actividad set ${cambio}`), cambio).rejects.toThrow();
    }
    await expect(cliente.query('delete from actividad')).rejects.toMatchObject(SE_NIEGA);
    await cliente.query(`update actividad set ${LIMPIAR}`);
    await expect(cliente.query(`update actividad set ${LIMPIAR}`)).rejects.toMatchObject(SE_NIEGA);
  });

  it.each([
    ['una reciente', { cuando: haceMeses(11) }],
    ['una firma vieja', { cuando: haceMeses(13), es_firma: true }],
    [
      'una vieja que nunca tuvo esos datos',
      { cuando: haceMeses(13), ip: null, navegador: null, sistema: null },
    ],
  ])('no deja limpiar %s', async (_, otros) => {
    const { cliente } = await instalacionAlDia();
    await sumar(cliente, otros);
    await expect(cliente.query(`update actividad set ${LIMPIAR}`)).rejects.toMatchObject(SE_NIEGA);
  });

  it('de la línea de un bloqueo deja solo sumar', async () => {
    const { cliente } = await instalacionAlDia();
    const cuando = haceMeses(1);
    await sumar(cliente, { cuando, intentos: 5, ultimo_intento: cuando });
    for (const cambio of [
      'intentos = 4',
      "intentos = 6, ultimo_intento = cuando - interval '1 hour'",
      'ultimo_intento = now()',
      `${SUMAR}, ip = null`,
      `${SUMAR}, cuando = now()`,
      `${SUMAR}, accion = 'otra'`,
    ]) {
      await expect(cliente.query(`update actividad set ${cambio}`), cambio).rejects.toMatchObject(
        SE_NIEGA,
      );
    }
    await cliente.query(`update actividad set ${SUMAR}`);
    expect((await cliente.query('select intentos from actividad')).rows).toEqual([{ intentos: 6 }]);
    await expect(cliente.query('delete from actividad')).rejects.toMatchObject(SE_NIEGA);
  });

  it('una entrada común no se puede convertir en un bloqueo', async () => {
    const { cliente } = await instalacionAlDia();
    await sumar(cliente);
    await expect(
      cliente.query('update actividad set intentos = 1, ultimo_intento = now()'),
    ).rejects.toMatchObject(SE_NIEGA);
  });
});

describe('la base no acepta una entrada mal armada', () => {
  it.each([
    ['una clase que no existe', { clase: 'otra' }],
    ['un usuario sin su nombre', { autor: 'usuario', usuario_id: ID }],
    ['un usuario en algo que hizo LegajoHYS', { usuario_id: ID, usuario_nombre: 'Marta Ejemplo' }],
    ['un trabajador con nombre', { cosa: 'trabajador', cosa_id: ID, cosa_nombre: 'Juan Ejemplo' }],
    ['un lugar sin su empresa', { lugar_id: ID, lugar_nombre: 'Planta Norte' }],
    ['un motivo de 501 letras', { motivo: 'x'.repeat(501) }],
    ['intentos sin la última hora', { intentos: 3 }],
    ['una limpia que conserva la IP', { limpiada_el: new Date() }],
  ])('%s', async (_, otros) => {
    const { cliente } = await instalacionAlDia();
    await expect(sumar(cliente, otros)).rejects.toMatchObject({ code: '23514' });
  });
});
