import { describe, expect, it } from 'vitest';
import { mostrarEntrada } from '@/lib/actividad/mostrar';
import { PEDRO } from '@/datos-ficticios/ingreso';
import { ingresar } from '@/lib/ingreso/ingresar';
import { anotarIntento } from '@/lib/ingreso/lineas';
import { instalacionConUsuarios, ponerElReloj } from './preparar';

describe('los intentos en el registro de actividad', () => {
  it('300 sobre Pedro dejan 6 líneas, y a la hora siguiente se empieza otra vez', async () => {
    ponerElReloj('2027-01-01T12:00:00Z');
    const { base, envio, lineas } = await instalacionConUsuarios();
    const intento = () => anotarIntento(base, { usuario: PEDRO, ...envio() });
    await Promise.all(Array.from({ length: 300 }, intento));

    const todas = await lineas();
    expect(todas.map(({ accion }) => accion).sort()).toEqual([
      ...Array(5).fill('ingreso-fallido-de-un-usuario'),
      'ingresos-fallidos-de-un-usuario',
    ]);
    // Dice sobre quién fue, y no que lo hizo él.
    for (const linea of todas) {
      expect(linea).toMatchObject({ autor: 'sin-usuario', cosaId: PEDRO.id, usuarioId: null });
    }
    const frases = todas.map((linea) => mostrarEntrada(linea).frase);
    expect(frases).toContain(
      'Sin usuario: intentó ingresar como el usuario Pedro Ejemplo, y no pudo',
    );
    expect(frases.find((frase) => frase.includes('295'))).toMatch(
      /^Sin usuario: 295 intentos de ingresar como el usuario Pedro Ejemplo, (a|entre) las /,
    );

    ponerElReloj('2027-01-01T12:59:59Z');
    await intento();
    expect(await lineas()).toHaveLength(6);
    ponerElReloj('2027-01-01T13:00:00Z');
    await intento();
    expect(await lineas()).toHaveLength(7);
  });

  it('300 con correos inventados en un día dejan una, que no dice ninguno', async () => {
    ponerElReloj('2027-01-01T12:00:00Z');
    const { base, envio, lineas } = await instalacionConUsuarios();
    const contrasena = 'otra cosa distinta';
    for (const correo of ['uno@inventado.com', 'dos@inventado.com']) {
      await ingresar({ correo, contrasena }, envio());
    }
    await Promise.all(Array.from({ length: 298 }, () => anotarIntento(base, envio())));
    // El día termina a la medianoche de Argentina.
    ponerElReloj('2027-01-02T02:59:00Z');
    await anotarIntento(base, envio());

    const [linea, ...otras] = await lineas();
    expect(otras).toEqual([]);
    expect(linea).toMatchObject({ accion: 'ingresos-fallidos-de-nadie', intentos: 301 });
    expect(JSON.stringify(linea)).not.toContain('inventado');

    ponerElReloj('2027-01-02T03:00:00Z');
    await anotarIntento(base, envio());
    expect(await lineas()).toHaveLength(2);
  });

  it('los de una espera suman también, aunque no se comprueben', async () => {
    const { envio, lineas } = await instalacionConUsuarios();
    for (let i = 0; i < 8; i += 1) {
      await ingresar({ correo: 'pedro@ejemplo.com', contrasena: 'otra cosa distinta' }, envio());
    }
    const todas = await lineas();
    expect(todas).toHaveLength(6);
    expect(todas.find(({ intentos }) => intentos)).toMatchObject({ intentos: 3 });
  });
});
