import { describe, expect, it } from 'vitest';
import { ACCIONES } from '@/lib/actividad/acciones';
import { CLASES } from '@/lib/actividad/clases';
import { COSAS_SIN_NOMBRE } from '@/lib/actividad/cosas';
import { reponerLosDatos } from '@/lib/db/reponer';
import { actividad } from '@/lib/db/tablas';
import { ENTORNO_DE_PRUEBA, instalacionAlDia } from './preparar';

describe('las entradas de ejemplo', () => {
  it('están todas las clases y las acciones, y reponer dos veces deja lo mismo', async () => {
    const { direccion, base } = await instalacionAlDia();
    const reponer = () =>
      reponerLosDatos({
        entorno: { ...ENTORNO_DE_PRUEBA, DATABASE_URL: direccion },
        confirmar: async () => true,
      });
    await reponer();
    const filas = await base.select().from(actividad).orderBy(actividad.id);
    await reponer();
    expect(await base.select().from(actividad).orderBy(actividad.id)).toEqual(filas);

    expect(filas.length).toBeGreaterThanOrEqual(75);
    expect(new Set(filas.map(({ clase }) => clase))).toEqual(new Set(Object.keys(CLASES)));
    expect(new Set(filas.map(({ accion }) => accion))).toEqual(new Set(Object.keys(ACCIONES)));

    // Ninguna nombra a un trabajador, ni dice qué decía un texto libre.
    for (const { cosa, cosaNombre, cambios } of filas) {
      if (cosa && Object.hasOwn(COSAS_SIN_NOMBRE, cosa)) expect(cosaNombre).toBeNull();
      for (const cambio of cambios ?? []) {
        if (cambio.clase === 'texto') expect(Object.keys(cambio).sort()).toEqual(['clase', 'dato']);
      }
    }
    expect(filas.some(({ cosa }) => cosa === 'trabajador')).toBe(true);

    // Y están los casos que hace falta poder mirar.
    const viejas = filas.filter(({ cuando }) => cuando < new Date('2025-12-28T03:00:00Z'));
    expect(viejas.filter(({ limpiadaEl }) => limpiadaEl).length).toBeGreaterThan(0);
    expect(viejas.filter(({ limpiadaEl, esFirma }) => !limpiadaEl && !esFirma)).toHaveLength(1);
    expect(viejas.filter(({ esFirma, ip }) => esFirma && ip)).toHaveLength(1);
    expect(filas.filter(({ intentos }) => intentos === 340)).toHaveLength(1);
    expect(filas.some(({ motivo }) => motivo?.includes('<script>'))).toBe(true);
    expect(filas.some(({ navegador }) => navegador === 'Navegador desconocido')).toBe(true);
    expect(filas.some(({ ip, navegador }) => !ip && navegador)).toBe(true);
  });
});
