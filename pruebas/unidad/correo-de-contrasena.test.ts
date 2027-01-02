import { describe, expect, it } from 'vitest';
import { correoDeContrasena } from '@/lib/correo/contrasena';
import { mandarCorreo, puedeMandarCorreos } from '@/lib/correo/mandar';
import type { Base } from '@/lib/db/base';

const DATOS = {
  para: 'pedro@ejemplo.com',
  nombre: 'Pedro',
  consultora: 'Consultora Ejemplo',
  sitio: 'https://legajo.ejemplo.com',
  enlace: 'https://legajo.ejemplo.com/contrasena-nueva?clave=abc',
};

describe('el correo para cambiar la contraseña', () => {
  it('dice de dónde viene, para qué es, cuánto dura y qué hacer si no se lo pidió', () => {
    const { para, asunto, texto } = correoDeContrasena(DATOS);
    expect(para).toBe(DATOS.para);
    expect(asunto).toContain('Consultora Ejemplo');
    for (const parte of [
      'Hola, Pedro',
      'LegajoHYS de Consultora Ejemplo (https://legajo.ejemplo.com)',
      'cambiar tu contraseña',
      DATOS.enlace,
      '1 hora',
      'una sola vez',
      'Si no fuiste vos',
    ]) {
      expect(texto).toContain(parte);
    }
  });

  it('un nombre con código adentro va como texto', () => {
    const nombre = '<img src=x onerror=alert(1)>';
    expect(correoDeContrasena({ ...DATOS, nombre }).texto).toContain(`Hola, ${nombre}:`);
  });

  it('sin la marca de prueba no se puede mandar', async () => {
    expect(puedeMandarCorreos({ INSTALACION_DE_PRUEBA: 'si' })).toBe(true);
    expect(puedeMandarCorreos({})).toBe(false);
    await expect(
      mandarCorreo({ para: '', asunto: '', texto: '' }, { base: {} as Base, entorno: {} }),
    ).rejects.toThrow('no puede mandar correos');
  });
});
