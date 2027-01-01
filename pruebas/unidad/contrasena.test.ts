import { describe, expect, it } from 'vitest';
import { esCorreo, emprolijarCorreo } from '@/lib/correo/direccion';
import { revisarContrasena } from '@/lib/ingreso/contrasena';
import { esLaClave, guardarClave } from '@/lib/ingreso/herramienta';
import { CONTRASENAS_COMUNES } from '@/lib/ingreso/contrasenas-comunes';

const MARTA = {
  consultora: 'Consultora Ejemplo de Higiene',
  nombre: 'Marta',
  apellido: 'Ibáñez',
  correo: 'mibanez@laboral.com',
};

describe('las reglas de la contraseña', () => {
  it.each([
    ['', 'caracteres o más'],
    ['mate1!', 'caracteres o más'],
    ['áéíóúñü', 'caracteres o más'],
    ['12345678', 'más usadas'],
    ['PASSWORD', 'más usadas'],
    ['Marta2027!', 'fácil de adivinar'],
    ['consultora ejemplo de higiene', 'fácil de adivinar'],
    ['Consultora2027', 'fácil de adivinar'],
    ['ibanez-IBÁÑEZ', 'fácil de adivinar'],
    ['mibanez@laboral.com', 'fácil de adivinar'],
    ['LegajoHYS 2027', 'fácil de adivinar'],
    ['legajohysmarta1234567', 'fácil de adivinar'],
    ['a'.repeat(129), 'hasta 128'],
  ])('rechaza «%s», y dice por qué', (contrasena, motivo) => {
    expect(revisarContrasena(contrasena, MARTA)).toContain(motivo);
  });

  it.each([
    'mate río lámpara verde',
    'Marta toma mate amargo',
    'solominusculas',
    '🧉🌵🧉🌵🧉🌵🧉🌵',
    'f'.repeat(32) + 'g'.repeat(32),
    'h'.repeat(128),
  ])('acepta «%s»', (contrasena) => {
    expect(revisarContrasena(contrasena, MARTA)).toBeUndefined();
  });

  it('un texto enorme se rechaza enseguida', () => {
    const empieza = performance.now();
    expect(revisarContrasena('a'.repeat(5_000_000), MARTA)).toContain('hasta 128');
    expect(performance.now() - empieza).toBeLessThan(50);
  });

  it('la lista trae 3.000, todas de 8 o más y en minúsculas', () => {
    expect(CONTRASENAS_COMUNES.size).toBe(3_000);
    for (const una of CONTRASENAS_COMUNES) {
      expect(una.length).toBeGreaterThanOrEqual(8);
      expect(una).toBe(una.toLowerCase());
    }
  });
});

describe('los correos', () => {
  it('se guardan en minúsculas y sin espacios en las puntas', () => {
    expect(emprolijarCorreo('  Marta@Ejemplo.COM ')).toBe('marta@ejemplo.com');
  });

  it.each(['marta@ejemplo.com', 'm.ejemplo+hys@correo.ejemplo.com.ar', "o'higgins@ejemplo.com"])(
    '«%s» está bien escrito',
    (correo) => expect(esCorreo(correo)).toBe(true),
  );

  it.each([
    '',
    'marta',
    'marta@',
    '@ejemplo.com',
    'marta@ejemplo',
    'ma rta@ejemplo.com',
    'a..b@ejemplo.com',
    `${'a'.repeat(250)}@ejemplo.com`,
    'marta@ejemplo.com\nbcc: otro@ejemplo.com',
  ])('«%s» no', (correo) => expect(esCorreo(correo)).toBe(false));
});

describe('cómo se guarda', () => {
  it('la misma tilde vale igual desde cualquier aparato, y un espacio de más, no', async () => {
    const guardada = await guardarClave('mate río lámpara'.normalize('NFC'));
    expect(guardada).not.toContain('mate');
    expect(await esLaClave(guardada, 'mate río lámpara'.normalize('NFD'))).toBe(true);
    expect(await esLaClave(guardada, 'mate rio lampara')).toBe(false);
    expect(await esLaClave(guardada, 'mate río lámpara ')).toBe(false);
  });
});
