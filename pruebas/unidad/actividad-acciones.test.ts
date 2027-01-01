import { describe, expect, it } from 'vitest';
import { ACCIONES } from '@/lib/actividad/acciones';
import {
  type Cambio,
  cambiosParaGuardar,
  fecha,
  numero,
  opcion,
  siNo,
  texto,
} from '@/lib/actividad/cambios';
import { CLASES } from '@/lib/actividad/clases';
import { COSAS_SIN_NOMBRE, type Cosa, nombreDeLaCosa } from '@/lib/actividad/cosas';
import { type Anotacion, armarFila } from '@/lib/actividad/fila';

const ID = '01900000-0000-7000-8000-000000000001';
const quien = { autor: 'usuario', id: ID, nombre: 'Marta Ejemplo' } as const;
const DNI = '11.111.111';

const filaDe = (anotacion: unknown) => armarFila({ quien }, anotacion as Anotacion);

describe('la lista de acciones', () => {
  it('cada una tiene su clase y su frase', () => {
    for (const [codigo, { clase, frase }] of Object.entries(ACCIONES)) {
      expect(Object.keys(CLASES), codigo).toContain(clase);
      expect(frase.trim(), codigo).not.toBe('');
    }
  });

  it('una que no está no se puede anotar', () => {
    for (const accion of ['inventada', 'toString', '__proto__']) {
      expect(() => filaDe({ accion })).toThrow('no está en la lista');
    }
  });

  it('la que lleva sobre qué fue lo pide, y a la que no, no le puede sobrar', () => {
    const cosa = { clase: 'equipo', id: ID, nombre: 'Matafuego 12' };
    expect(() => filaDe({ accion: 'borrar' })).toThrow('sobre qué');
    expect(() => filaDe({ accion: 'ingresar', cosa })).toThrow('sobre qué');
  });

  it('la clase y si es una firma salen de la lista', () => {
    const cosa = { clase: 'checklist', id: ID } as const;
    expect(filaDe({ accion: 'firmar', cosa })).toMatchObject({ clase: 'cambio', esFirma: true });
    expect(filaDe({ accion: 'anular', cosa })).toMatchObject({ clase: 'borrado', esFirma: false });
  });

  it('no acepta datos propios que no declaró, ni le pueden faltar los suyos', () => {
    const cosa = { clase: 'visita', id: ID };
    const correos = ['planta@ejemplo.com'];
    expect(filaDe({ accion: 'mandar-constancia', cosa, datos: { correos } }).datos).toEqual({
      correos,
    });
    for (const datos of [undefined, {}, { correos: [] }, { correos: [`Juan, DNI ${DNI}`] }]) {
      expect(() => filaDe({ accion: 'mandar-constancia', cosa, datos })).toThrow('correos');
    }
    const deMas = { correos, nota: DNI };
    expect(() => filaDe({ accion: 'mandar-constancia', cosa, datos: deMas })).toThrow('no declaró');
    expect(() => filaDe({ accion: 'ingresar', datos: { nota: DNI } })).toThrow('no declaró');
  });
});

describe('sobre qué se hizo', () => {
  it('lo que puede nombrar a una persona no acepta un nombre', () => {
    for (const clase of Object.keys(COSAS_SIN_NOMBRE)) {
      expect(nombreDeLaCosa({ clase, id: ID } as Cosa)).toBeNull();
      expect(() => nombreDeLaCosa({ clase, id: ID, nombre: 'Juan' } as never)).toThrow('persona');
      expect(() => nombreDeLaCosa({ clase, id: ID, tipo: 'Juan' } as never)).toThrow('persona');
    }
    // @ts-expect-error Tampoco deja escribirlo.
    const conNombre: Cosa = { clase: 'trabajador', id: ID, nombre: 'Juan Ejemplo' };
    expect(() => nombreDeLaCosa(conNombre)).toThrow('persona');
  });

  it('un documento lleva su tipo, y no su detalle', () => {
    expect(nombreDeLaCosa({ clase: 'documento', id: ID, tipo: 'Medición de ruido' })).toBe(
      'Medición de ruido',
    );
    expect(() =>
      nombreDeLaCosa({ clase: 'documento', id: ID, tipo: 'Curso', nombre: DNI } as never),
    ).toThrow('su tipo');
    expect(() => nombreDeLaCosa({ clase: 'documento', id: ID } as never)).toThrow('su tipo');
  });

  it('una clase que no existe se rechaza', () => {
    expect(() => nombreDeLaCosa({ clase: 'toString', id: ID } as never)).toThrow('no existe');
  });
});

describe('los datos que cambiaron', () => {
  it('guardan el valor anterior y el nuevo, menos en un texto libre', () => {
    const LISTA = { pendiente: 'Pendiente', cerrada: 'Cerrada' };
    const cambios = [
      fecha('Vencimiento', null, '2027-08-14'),
      numero('Cantidad', 5, 10),
      opcion('Estado', 'pendiente', 'cerrada', LISTA),
      siNo('Se renueva', true, false),
      texto('Detalle'),
    ];
    expect(cambiosParaGuardar(cambios)).toEqual([
      { dato: 'Vencimiento', clase: 'fecha', antes: null, despues: '2027-08-14' },
      { dato: 'Cantidad', clase: 'numero', antes: 5, despues: 10 },
      { dato: 'Estado', clase: 'opcion', antes: 'Pendiente', despues: 'Cerrada' },
      { dato: 'Se renueva', clase: 'si-no', antes: true, despues: false },
      { dato: 'Detalle', clase: 'texto' },
    ]);
  });

  it('un texto libre no tiene dónde poner qué decía', () => {
    // @ts-expect-error La función no recibe el valor.
    const conValor = texto('Detalle', `Curso de Juan, DNI ${DNI}`);
    expect(JSON.stringify(conValor)).not.toContain(DNI);
    // Y si alguien lo agrega a mano, tampoco se guarda.
    const aMano = { ...texto('Detalle'), antes: DNI, despues: DNI } as Cambio;
    expect(cambiosParaGuardar([aMano])).toEqual([{ dato: 'Detalle', clase: 'texto' }]);
  });

  it('lo que no es de su clase se rechaza, sin repetir el valor', () => {
    const malos = [
      () => fecha('Vencimiento', null, DNI),
      () => numero('Cantidad', Number.NaN, 1),
      () => opcion('Estado', null, DNI as never, { cerrada: 'Cerrada' }),
      () => opcion('Estado', null, 'toString' as never, { cerrada: 'Cerrada' }),
      () => siNo('Se renueva', null, DNI as never),
    ];
    for (const malo of malos) {
      expect(malo).toThrow();
      expect(malo).not.toThrow(DNI);
    }
  });

  it('los que quedaron igual no van', () => {
    expect(cambiosParaGuardar([numero('Cantidad', 5, 5)])).toBeNull();
  });
});

describe('el motivo', () => {
  const cosa = { clase: 'visita', id: ID } as const;
  it('va entero, y uno de más de 500 letras no se corta: se rechaza', () => {
    const justo = 'ñ'.repeat(500);
    expect(filaDe({ accion: 'anular', cosa, motivo: justo }).motivo).toBe(justo);
    expect(() => filaDe({ accion: 'anular', cosa, motivo: `${justo}x` })).toThrow('500 letras');
  });

  it('vacío, es como si no estuviera', () => {
    expect(filaDe({ accion: 'anular', cosa, motivo: '  ' }).motivo).toBeNull();
  });
});
