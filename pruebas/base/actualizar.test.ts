import { createServer, connect, type AddressInfo } from 'node:net';
import { fileURLToPath } from 'node:url';
import type { Client } from 'pg';
import { expect, describe, it, onTestFinished } from 'vitest';
import { actualizarLaBase } from '@/lib/db/actualizar';
import { conCandado } from '@/lib/db/candado';
import { conectar } from '@/lib/db/conexion';
import { baseDescartable, cambiosDeEjemplo, existeLaTabla } from './preparar';

const VERSION_1 = cambiosDeEjemplo('version-1');
const VERSION_2 = cambiosDeEjemplo('version-2');
const LOS_DE_LEGAJOHYS = fileURLToPath(new URL('../../drizzle', import.meta.url));

async function columnas(cliente: Client): Promise<string[]> {
  const { rows } = await cliente.query<{ column_name: string }>(
    "select column_name from information_schema.columns where table_name = 'ejemplo' order by 1",
  );
  return rows.map((fila) => fila.column_name);
}

async function cuentaDeCambios(cliente: Client): Promise<number> {
  const { rows } = await cliente.query('select * from drizzle.__drizzle_migrations');
  return rows.length;
}

/** La versión 1 ya instalada, con un dato cargado. */
async function instalacionConDatos() {
  const base = await baseDescartable();
  await actualizarLaBase({ direccion: base.direccion, carpeta: VERSION_1 });
  await base.cliente.query("insert into ejemplo values (1, 'Empresa Ejemplo SA')");
  return base;
}

describe('actualizar la base', () => {
  it('prepara una base vacía con los cambios de LegajoHYS', async () => {
    const { direccion, cliente } = await baseDescartable();
    await actualizarLaBase({ direccion, carpeta: LOS_DE_LEGAJOHYS });
    expect(await existeLaTabla(cliente, 'drizzle.__drizzle_migrations')).toBe(true);
  });

  it('aplica todos los cambios en una base vacía, y repetirlo no cambia nada', async () => {
    const { direccion, cliente } = await baseDescartable();
    expect(await actualizarLaBase({ direccion, carpeta: VERSION_2 })).toEqual([
      '0000_crear_ejemplo',
      '0001_sumar_detalle',
    ]);
    expect(await actualizarLaBase({ direccion, carpeta: VERSION_2 })).toEqual([]);
    expect(await cuentaDeCambios(cliente)).toBe(2);
  });

  it('aplica solo lo que falta, y los datos siguen', async () => {
    const { direccion, cliente } = await instalacionConDatos();
    expect(await actualizarLaBase({ direccion, carpeta: VERSION_2 })).toEqual([
      '0001_sumar_detalle',
    ]);
    const { rows } = await cliente.query('select * from ejemplo');
    expect(rows).toEqual([{ id: 1, nombre: 'Empresa Ejemplo SA', detalle: null }]);
  });

  it('si un cambio falla, no queda nada a medias y dice cuál fue', async () => {
    const { direccion, cliente } = await instalacionConDatos();
    await expect(
      actualizarLaBase({ direccion, carpeta: cambiosDeEjemplo('version-que-falla') }),
    ).rejects.toThrow(/0001_cambio_que_falla.*no_existe.*No quedó nada a medias.*42P01/);

    expect(await columnas(cliente)).toEqual(['id', 'nombre']);
    const { rows } = await cliente.query('select * from ejemplo');
    expect(rows).toEqual([{ id: 1, nombre: 'Empresa Ejemplo SA' }]);
    expect(await cuentaDeCambios(cliente)).toBe(1);

    // Y la versión corregida se puede publicar después.
    await actualizarLaBase({ direccion, carpeta: VERSION_2 });
    expect(await cuentaDeCambios(cliente)).toBe(2);
  });

  it('en una base vacía, si falla el segundo cambio tampoco queda el primero', async () => {
    const { direccion, cliente } = await baseDescartable();
    await expect(
      actualizarLaBase({ direccion, carpeta: cambiosDeEjemplo('version-que-falla') }),
    ).rejects.toThrow('0001_cambio_que_falla');
    expect(await existeLaTabla(cliente, 'ejemplo')).toBe(false);
  });

  it('si el cambio que falla repite una instrucción de uno ya aplicado, nombra al nuevo', async () => {
    const { direccion, cliente } = await instalacionConDatos();
    await expect(
      actualizarLaBase({ direccion, carpeta: cambiosDeEjemplo('version-repetida') }),
    ).rejects.toThrow(/Falló el cambio 0001_repite_el_anterior: .*42P07/);
    expect(await cuentaDeCambios(cliente)).toBe(1);
  });

  it('si falta el archivo de un cambio, dice cuál y no toca nada', async () => {
    const { direccion, cliente } = await instalacionConDatos();
    const error = await actualizarLaBase({
      direccion,
      carpeta: cambiosDeEjemplo('version-incompleta'),
    }).catch((e: unknown) => e);
    expect(String(error)).toContain('Falta el archivo 0001_no_esta.sql');
    expect(String(error)).not.toContain('Se cortó la conexión');
    expect(await cuentaDeCambios(cliente)).toBe(1);
  });

  it('si se corta la conexión en el medio, lo dice y no queda nada a medias', async () => {
    const { direccion, cliente } = await instalacionConDatos();
    const resultado = actualizarLaBase({ direccion, carpeta: VERSION_2 }).catch((e: unknown) => e);
    // El cambio espera medio segundo antes de tocar las tablas: ahí se corta.
    await expect
      .poll(
        async () => {
          const { rows } = await cliente.query(
            "select pg_terminate_backend(pid) from pg_stat_activity where datname = current_database() and state = 'active' and query like '%pg_sleep%' and pid <> pg_backend_pid()",
          );
          return rows.length;
        },
        { interval: 20, timeout: 5_000 },
      )
      .toBe(1);
    expect(String(await resultado)).toContain('Se cortó la conexión');
    expect(await cuentaDeCambios(cliente)).toBe(1);
    expect(await columnas(cliente)).toEqual(['id', 'nombre']);
  });

  it('el error no muestra los datos guardados', async () => {
    const { direccion } = await instalacionConDatos();
    const carpeta = cambiosDeEjemplo('version-con-datos-que-fallan');
    const error = await actualizarLaBase({ direccion, carpeta }).catch((e: unknown) => e);
    expect(String(error)).toContain('0001_nombre_a_numero');
    expect(String(error)).not.toContain('Empresa Ejemplo SA');
  });

  it('dos publicaciones a la vez aplican cada cambio una sola vez', async () => {
    const { direccion, cliente } = await instalacionConDatos();
    const resultados = await Promise.all([
      actualizarLaBase({ direccion, carpeta: VERSION_2 }),
      actualizarLaBase({ direccion, carpeta: VERSION_2 }),
    ]);
    expect(resultados.flat()).toEqual(['0001_sumar_detalle']);
    expect(await cuentaDeCambios(cliente)).toBe(2);
  });

  it('si la otra publicación no termina, falla sin tocar nada', async () => {
    const { direccion, cliente } = await instalacionConDatos();
    const otra = await conectar(direccion);
    onTestFinished(() => otra.end());
    await conCandado(otra, async () => {
      await expect(
        actualizarLaBase({ direccion, carpeta: VERSION_2, esperaDelTurno: 200 }),
      ).rejects.toThrow('Otra publicación');
    });
    expect(await cuentaDeCambios(cliente)).toBe(1);
  });

  it('no saltea en silencio un cambio con fecha anterior al último', async () => {
    const { direccion, cliente } = await instalacionConDatos();
    await expect(
      actualizarLaBase({ direccion, carpeta: cambiosDeEjemplo('fuera-de-orden') }),
    ).rejects.toThrow('0001_atrasado');
    expect(await cuentaDeCambios(cliente)).toBe(1);
  });

  it('espera a una base que tarda en despertar', async () => {
    const { direccion, cliente } = await baseDescartable();
    const real = new URL(direccion);

    // Un paso intermedio que durante el primer segundo corta todas las conexiones.
    const despierta = Date.now() + 1_000;
    let cortadas = 0;
    const intermedio = createServer((entrada) => {
      entrada.on('error', () => {});
      if (Date.now() < despierta) {
        cortadas += 1;
        entrada.destroy();
        return;
      }
      const salida = connect(Number(real.port), real.hostname);
      salida.on('error', () => entrada.destroy());
      entrada.pipe(salida).pipe(entrada);
    });
    await new Promise<void>((listo) => intermedio.listen(0, '127.0.0.1', listo));
    onTestFinished(() => void intermedio.close());

    const dormida = new URL(direccion);
    dormida.hostname = '127.0.0.1';
    dormida.port = String((intermedio.address() as AddressInfo).port);
    await actualizarLaBase({ direccion: dormida.href, carpeta: VERSION_1 });

    expect(cortadas).toBeGreaterThan(0);
    expect(await existeLaTabla(cliente, 'ejemplo')).toBe(true);
  });
});
