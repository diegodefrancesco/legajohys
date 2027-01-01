import { describe, expect, it } from 'vitest';
import { fecha, numero, opcion, siNo, texto } from '@/lib/actividad/cambios';
import { ACCIONES } from '@/lib/actividad/acciones';
import { type Anotacion, armarFila, type Quien } from '@/lib/actividad/fila';
import { mostrarEntrada } from '@/lib/actividad/mostrar';
import type { FilaDeActividad } from '@/lib/db/tablas';

const ID = '01900000-0000-7000-8000-000000000001';
const PEDRO: Quien = { autor: 'usuario', id: ID, nombre: 'Pedro Ejemplo' };
const EMPRESA = { id: ID, nombre: 'Empresa Ejemplo SA' };
const MATAFUEGO = { clase: 'equipo', id: ID, nombre: 'Matafuego 12' } as const;

const VACIA = {
  cuando: new Date('2026-12-10T02:30:00Z'),
  limpiadaEl: null,
  intentos: null,
  ultimoIntento: null,
  pedido: null,
  orden: null,
};

function entrada(
  anotacion: Anotacion,
  { quien = PEDRO, ...otros }: Partial<FilaDeActividad> & { quien?: Quien } = {},
) {
  return mostrarEntrada({
    ...VACIA,
    ...armarFila({ quien }, anotacion),
    ...otros,
  } as FilaDeActividad);
}
const nombres = (datos: { nombre: string }[]) => datos.map(({ nombre }) => nombre);

describe('la frase de una entrada', () => {
  it('dice quién fue, qué hizo y sobre qué', () => {
    expect(entrada({ accion: 'modificar', cosa: MATAFUEGO }).frase).toBe(
      'Pedro Ejemplo modificó el equipo Matafuego 12',
    );
    expect(
      entrada({ accion: 'borrar', cosa: { clase: 'documento', id: ID, tipo: 'Plano' } }).frase,
    ).toBe('Pedro Ejemplo borró un documento: Plano');
    expect(
      entrada({
        accion: 'eliminar-empresa',
        cosa: { clase: 'empresa', ...EMPRESA },
        datos: { sinCopiaAlDia: true },
      }).frase,
    ).toBe('Pedro Ejemplo eliminó definitivamente Empresa Ejemplo SA');
  });

  it('a un trabajador no lo nombra', () => {
    const cosa = { clase: 'trabajador', id: ID } as const;
    expect(entrada({ accion: 'modificar', cosa }).frase).toBe(
      'Pedro Ejemplo modificó un trabajador',
    );
  });

  it('lo que hace sola la aplicación es de LegajoHYS, y lo de quien no ingresó, de nadie', () => {
    expect(
      entrada({ accion: 'sacar-de-servicio', cosa: MATAFUEGO }, { quien: { autor: 'sistema' } })
        .frase,
    ).toBe('LegajoHYS sacó de servicio el equipo Matafuego 12');
    expect(entrada({ accion: 'ingreso-fallido' }, { quien: { autor: 'sin-usuario' } }).frase).toBe(
      'Sin usuario: intentó ingresar, con una contraseña equivocada',
    );
  });

  it('la de un bloqueo dice cuántos intentos y entre qué horas', () => {
    const bloqueo = (intentos: number, desde: string, hasta: string) =>
      entrada(
        { accion: 'ingreso-fallido' },
        {
          quien: { autor: 'sin-usuario' },
          accion: 'bloqueo-de-ingreso',
          intentos,
          cuando: new Date(desde),
          ultimoIntento: new Date(hasta),
        },
      ).frase;
    expect(bloqueo(340, '2026-12-19T05:00:00Z', '2026-12-19T07:00:00Z')).toBe(
      'Sin usuario: 340 intentos de ingresar durante un bloqueo, entre las 02:00 y las 04:00',
    );
    expect(bloqueo(2, '2026-12-19T02:50:00Z', '2026-12-19T03:10:00Z')).toBe(
      'Sin usuario: 2 intentos de ingresar durante un bloqueo, entre el 18/12/2026, 23:50 y el 19/12/2026, 00:10',
    );
    expect(bloqueo(1, '2026-12-19T05:00:00Z', '2026-12-19T05:00:00Z')).toBe(
      'Sin usuario: 1 intento de ingresar durante un bloqueo, a las 02:00',
    );
  });

  it('ninguna deja a la vista un código ni un hueco', () => {
    for (const [accion, { frase }] of Object.entries(ACCIONES)) {
      const conCosa = frase.includes('{cosa}') ? { cosa: 'equipo', cosaNombre: 'Grúa 1' } : {};
      const { frase: entera } = entrada({ accion: 'ingresar' }, {
        accion,
        ...conCosa,
      } as Partial<FilaDeActividad>);
      expect(entera).not.toMatch(/[{}_]|undefined|null|\w-\w/);
    }
  });

  it('una que anotó una versión más nueva se muestra igual', () => {
    expect(entrada({ accion: 'ingresar' }, { accion: 'del-futuro' }).frase).toBe(
      'Pedro Ejemplo hizo algo que esta versión de LegajoHYS no conoce',
    );
  });

  it('un nombre con signos raros se muestra tal cual', () => {
    const cosa = { ...MATAFUEGO, nombre: "$& $1 $' <b>" };
    expect(entrada({ accion: 'modificar', cosa }).frase).toContain("$& $1 $' <b>");
  });
});

describe('el detalle de una entrada', () => {
  it('dice el valor anterior y el nuevo, y de un texto libre, solo que se modificó', () => {
    const cambios = [
      fecha('Vencimiento', '2026-12-15', '2027-12-15'),
      fecha('Plazo', null, '2027-01-29'),
      numero('Cantidad', 1_000, 2.5),
      opcion('Estado', 'a', 'b', { a: 'Pendiente', b: 'Cerrada' }),
      siNo('Se renueva', true, false),
      texto('Detalle'),
    ];
    expect(entrada({ accion: 'modificar', cosa: MATAFUEGO, cambios }).cambios).toEqual([
      { nombre: 'Vencimiento', valor: 'Antes: 15/12/2026. Ahora: 15/12/2027' },
      { nombre: 'Plazo', valor: 'Antes: vacío. Ahora: 29/01/2027' },
      { nombre: 'Cantidad', valor: 'Antes: 1.000. Ahora: 2,5' },
      { nombre: 'Estado', valor: 'Antes: Pendiente. Ahora: Cerrada' },
      { nombre: 'Se renueva', valor: 'Antes: Sí. Ahora: No' },
      { nombre: 'Detalle', valor: 'Se modificó' },
    ]);
  });

  it('lo que no hay no aparece', () => {
    const { datos, cambios, donde } = entrada({ accion: 'ingresar' });
    expect(datos).toEqual([
      { nombre: 'Cuándo', valor: '09/12/2026, 23:30' },
      { nombre: 'Quién', valor: 'Pedro Ejemplo' },
    ]);
    expect(cambios).toEqual([]);
    expect(donde).toBe('');
  });

  it('muestra todo lo que se guardó', () => {
    const { datos, donde } = entrada(
      {
        accion: 'mandar-constancia',
        cosa: { clase: 'visita', id: ID },
        datos: { correos: ['a@ejemplo.com', 'b@ejemplo.com'] },
        motivo: 'Lo pidieron',
        deQuien: { id: ID, nombre: 'Carla Ejemplo' },
        empresa: EMPRESA,
        lugar: { id: ID, nombre: 'Planta Norte' },
      },
      { ip: '203.0.113.10', navegador: 'Chrome', sistema: 'Android' },
    );
    expect(donde).toBe('Planta Norte, Empresa Ejemplo SA');
    expect(datos.slice(2)).toEqual([
      { nombre: 'Lugar', valor: 'Planta Norte' },
      { nombre: 'Empresa', valor: 'Empresa Ejemplo SA' },
      { nombre: 'Lo había cargado', valor: 'Carla Ejemplo' },
      { nombre: 'Motivo', valor: 'Lo pidieron' },
      { nombre: 'Se mandó a', valor: 'a@ejemplo.com, b@ejemplo.com' },
      { nombre: 'IP', valor: '203.0.113.10' },
      { nombre: 'Navegador', valor: 'Chrome' },
      { nombre: 'Sistema', valor: 'Android' },
    ]);
    expect(JSON.stringify(datos)).not.toContain(ID);
  });

  it('lo que guardó una versión más nueva se muestra igual, sea lo que sea', () => {
    const { datos, cambios } = entrada({ accion: 'ingresar' }, {
      datos: { a: 1_045, b: 'suelto', c: null, d: { e: 1 }, f: ['x', 2], g: true },
      cambios: [
        { dato: 'Lista', clase: 'del-futuro', antes: ['x', 'y'], despues: { e: 1 } },
        { dato: 'Otra', clase: 'del-futuro' },
      ],
    } as unknown as Partial<FilaDeActividad>);
    const NO_SABE = 'algo que esta versión de LegajoHYS no sabe mostrar';
    expect(datos.slice(2)).toEqual(
      ['1.045', 'suelto', 'vacío', NO_SABE, 'x, 2', 'Sí'].map((valor) => ({
        nombre: 'Otro dato',
        valor,
      })),
    );
    expect(cambios).toEqual([
      { nombre: 'Lista', valor: `Antes: x, y. Ahora: ${NO_SABE}` },
      { nombre: 'Otra', valor: 'Se modificó' },
    ]);
  });

  it('que los datos de la conexión se borraron lo dice solo la que se limpió, con su día', () => {
    const limpia = entrada(
      { accion: 'ingresar' },
      { limpiadaEl: new Date('2027-12-11T02:00:00Z') },
    );
    expect(limpia.datos.at(-1)).toEqual({
      nombre: 'IP, navegador y sistema',
      valor: 'Se borraron el 10/12/2027, por tener más de 12 meses',
    });
    expect(nombres(entrada({ accion: 'ingresar' }).datos)).not.toContain('IP, navegador y sistema');
  });
});
