import { type Anotacion, armarFila, comienzoDeLaFila, type Quien } from '@/lib/actividad/fila';
import { fecha, numero, opcion, siNo, texto } from '@/lib/actividad/cambios';
import { actividad, type FilaNueva } from '@/lib/db/tablas';
import type { Origen } from '@/lib/pedido/origen';
import type { DatosFicticios } from '.';
import { ANA, CARLA, id, MARTA, PEDRO } from './ingreso';

// Personas, empresas, lugares y direcciones inventados. Las IP son de las reservadas para ejemplos.

const EMPRESA = { id: id(11), nombre: 'Empresa Ejemplo SA' };
const CONSTRUCTORA = { id: id(12), nombre: 'Constructora Ejemplo SRL' };
const ELIMINADA = { id: id(13), nombre: 'Talleres Ejemplo SA' };

const NORTE = { empresa: EMPRESA, lugar: { id: id(21), nombre: 'Planta Norte' } };
const SUR = { empresa: EMPRESA, lugar: { id: id(22), nombre: 'Planta Sur' } };
const OBRA = { empresa: CONSTRUCTORA, lugar: { id: id(23), nombre: 'Obra Ejemplo' } };
const TALLER = { empresa: ELIMINADA, lugar: { id: id(24), nombre: 'Taller Ejemplo' } };

const MATAFUEGO = { clase: 'equipo', id: id(31), nombre: 'Matafuego 12' } as const;
const AUTOELEVADOR = { clase: 'equipo', id: id(32), nombre: 'Autoelevador 3' } as const;
const PLANTILLA = { clase: 'plantilla', id: id(33), nombre: 'Control de matafuegos' } as const;
const TRABAJADOR = { clase: 'trabajador', id: id(34) } as const;
const VISITA = { clase: 'visita', id: id(35) } as const;
const CHECKLIST = { clase: 'checklist', id: id(36) } as const;
const ACCION = { clase: 'accion', id: id(37) } as const;
const documento = (tipo: string, cual = 40) =>
  ({ clase: 'documento', id: id(cual), tipo }) as const;

const OFICINA: Origen = { ip: '203.0.113.10', navegador: 'Chrome', sistema: 'Windows' };
const CELULAR: Origen = { ip: '198.51.100.24', navegador: 'Chrome', sistema: 'Android' };
const IPHONE: Origen = { ip: '198.51.100.87', navegador: 'Safari', sistema: 'iPhone' };
const AFUERA: Origen = { ip: '192.0.2.200', navegador: 'Firefox', sistema: 'Linux' };

const ESTADOS = { pendiente: 'Pendiente', 'en-curso': 'En curso', cerrada: 'Cerrada' };

type Persona = { id: string; nombre: string };
/** Cuándo fue, en la hora de Argentina; quién; desde dónde, y qué hizo. */
type Ejemplo = [
  cuando: string,
  quien: Persona | 'sistema' | 'nadie',
  Origen | undefined,
  Anotacion,
];

const EJEMPLOS: Ejemplo[] = [
  // Lo de hace más de un año. La limpieza ya pasó por casi todas.
  ['2025-11-03 18:00', MARTA, OFICINA, { accion: 'crear-instalacion' }],
  ['2025-11-05 09:40', MARTA, OFICINA, { accion: 'crear', cosa: { clase: 'empresa', ...EMPRESA } }],
  [
    '2025-11-05 10:15',
    MARTA,
    OFICINA,
    { accion: 'crear', cosa: { clase: 'lugar', ...NORTE.lugar }, ...NORTE },
  ],
  ['2025-11-18 16:20', PEDRO, CELULAR, { accion: 'firmar', cosa: CHECKLIST, ...NORTE }],
  [
    '2025-11-20 11:05',
    ANA,
    OFICINA,
    { accion: 'subir-documento', cosa: documento('Plano de evacuación'), ...NORTE },
  ],
  [
    '2025-12-03 08:55',
    CARLA,
    CELULAR,
    { accion: 'subir-documento', cosa: documento('Medición de iluminación', 41), ...SUR },
  ],

  // Durante el año.
  [
    '2026-02-10 10:30',
    MARTA,
    OFICINA,
    { accion: 'crear', cosa: { clase: 'empresa', ...CONSTRUCTORA } },
  ],
  [
    '2026-03-12 15:10',
    MARTA,
    OFICINA,
    { accion: 'archivar', cosa: { clase: 'lugar', ...TALLER.lugar }, ...TALLER },
  ],
  [
    '2026-04-08 09:20',
    ANA,
    OFICINA,
    { accion: 'crear', cosa: { clase: 'grupo', id: id(51), nombre: 'Zona Norte' } },
  ],
  [
    '2026-05-14 12:45',
    PEDRO,
    CELULAR,
    {
      accion: 'mandar-constancia',
      cosa: VISITA,
      datos: { correos: ['planta@ejemplo.com', 'compras@ejemplo.com'] },
      ...NORTE,
    },
  ],
  [
    '2026-06-02 17:30',
    MARTA,
    OFICINA,
    { accion: 'descargar-copia', cosa: { clase: 'empresa', ...ELIMINADA }, empresa: ELIMINADA },
  ],
  [
    '2026-06-02 17:42',
    MARTA,
    OFICINA,
    {
      accion: 'eliminar-empresa',
      cosa: { clase: 'empresa', ...ELIMINADA },
      empresa: ELIMINADA,
      datos: { sinCopiaAlDia: false },
    },
  ],
  ['2026-07-21 11:00', ANA, OFICINA, { accion: 'crear', cosa: PLANTILLA }],
  [
    '2026-08-19 10:10',
    CARLA,
    IPHONE,
    { accion: 'modificar', cosa: TRABAJADOR, cambios: [texto('DNI')], ...SUR },
  ],
  ['2026-08-26 07:55', PEDRO, CELULAR, { accion: 'cambiar-contrasena-por-correo' }],
  [
    '2026-09-09 14:25',
    ANA,
    OFICINA,
    { accion: 'descargar-plan-de-accion', datos: { conFirma: true }, ...NORTE },
  ],
  ['2026-10-06 09:00', MARTA, OFICINA, { accion: 'archivar', cosa: PLANTILLA }],
  ['2026-10-07 09:30', MARTA, OFICINA, { accion: 'reactivar', cosa: PLANTILLA }],
  ['2026-10-27 20:10', ANA, OFICINA, { accion: 'entrar-con-emergencia' }],

  // Las últimas semanas.
  ['2026-11-24 08:50', 'nadie', AFUERA, { accion: 'entrar-a-la-consulta', ...NORTE }],
  [
    '2026-11-26 18:05',
    'nadie',
    { ip: '192.0.2.77', navegador: 'Navegador desconocido', sistema: null },
    { accion: 'ingreso-fallido' },
  ],
  [
    '2026-11-27 02:58',
    'nadie',
    AFUERA,
    { accion: 'ingreso-fallido-de-un-usuario', cosa: { clase: 'usuario', ...PEDRO } },
  ],
  // Una en la que el hosting no informó la IP.
  [
    '2026-12-01 10:40',
    CARLA,
    { ip: null, navegador: 'Chrome', sistema: 'Android' },
    { accion: 'subir-documento', cosa: documento('Planilla de asistencia', 42), ...OBRA },
  ],
  [
    '2026-12-02 12:15',
    PEDRO,
    CELULAR,
    {
      accion: 'acceso-negado',
      cosa: { clase: 'empresa', ...CONSTRUCTORA },
      empresa: CONSTRUCTORA,
    },
  ],

  // La semana de Pedro.
  ['2026-12-07 08:10', PEDRO, CELULAR, { accion: 'ingresar' }],
  [
    '2026-12-07 08:32',
    PEDRO,
    CELULAR,
    {
      accion: 'modificar',
      cosa: documento('Medición de ruido', 43),
      cambios: [fecha('Vencimiento', '2026-12-15', '2027-12-15'), texto('Detalle')],
      ...NORTE,
    },
  ],
  [
    '2026-12-07 09:05',
    PEDRO,
    CELULAR,
    {
      accion: 'modificar',
      cosa: MATAFUEGO,
      cambios: [numero('Capacidad en kilos', 5, 10), siNo('Se recarga', false, true)],
      ...NORTE,
    },
  ],
  [
    '2026-12-08 10:20',
    PEDRO,
    CELULAR,
    {
      accion: 'borrar',
      cosa: documento('Planilla de asistencia', 44),
      motivo: 'Se cargó en la planta equivocada.',
      deQuien: CARLA,
      ...NORTE,
    },
  ],
  [
    '2026-12-08 11:45',
    PEDRO,
    CELULAR,
    {
      accion: 'anular',
      cosa: VISITA,
      motivo: '<b>Fecha equivocada</b><script>document.title = "entró"</script>',
      deQuien: PEDRO,
      ...NORTE,
    },
  ],
  ['2026-12-09 23:30', PEDRO, IPHONE, { accion: 'firmar', cosa: CHECKLIST, ...SUR }],
  [
    '2026-12-10 09:15',
    PEDRO,
    CELULAR,
    {
      accion: 'descartar',
      cosa: { clase: 'borrador', id: id(45) },
      motivo: 'Estaba empezado dos veces.',
      deQuien: CARLA,
      ...SUR,
    },
  ],
  [
    '2026-12-11 16:50',
    PEDRO,
    CELULAR,
    { accion: 'descargar-documento', cosa: documento('Medición de ruido', 43), ...NORTE },
  ],

  ['2026-12-14 09:10', ANA, OFICINA, { accion: 'crear', cosa: TRABAJADOR, ...NORTE }],
  [
    '2026-12-15 13:20',
    ANA,
    OFICINA,
    {
      accion: 'modificar',
      cosa: ACCION,
      cambios: [
        opcion('Estado', 'pendiente', 'en-curso', ESTADOS),
        fecha('Plazo', null, '2027-01-29'),
      ],
      ...SUR,
    },
  ],
  [
    '2026-12-17 07:00',
    'sistema',
    undefined,
    {
      accion: 'sacar-de-servicio',
      cosa: AUTOELEVADOR,
      ...SUR,
    },
  ],
  [
    '2026-12-21 10:00',
    CARLA,
    IPHONE,
    { accion: 'anular', cosa: CHECKLIST, motivo: 'Era de otro equipo.', deQuien: ANA, ...SUR },
  ],
  [
    '2026-12-22 15:35',
    MARTA,
    OFICINA,
    { accion: 'borrar', cosa: { clase: 'vencimiento', id: id(46) }, deQuien: PEDRO, ...OBRA },
  ],
  [
    '2026-12-28 11:25',
    ANA,
    OFICINA,
    { accion: 'descargar-plan-de-accion', datos: { conFirma: false }, ...SUR },
  ],
  ['2026-12-29 19:48', 'nadie', IPHONE, { accion: 'ingreso-fallido' }],
  ['2026-12-29 19:49', CARLA, IPHONE, { accion: 'ingresar' }],
];

/** Lo de todos los meses: cada uno entra, y Ana baja un documento. */
const MESES = [
  ...['2025-11', '2025-12'],
  ...Array.from({ length: 12 }, (_, i) => `2026-${String(i + 1).padStart(2, '0')}`),
];
const DE_RUTINA = MESES.flatMap((mes): Ejemplo[] => [
  [`${mes}-04 08:05`, MARTA, OFICINA, { accion: 'ingresar' }],
  [`${mes}-16 08:20`, ANA, OFICINA, { accion: 'ingresar' }],
  [
    `${mes}-16 08:45`,
    ANA,
    OFICINA,
    { accion: 'descargar-documento', cosa: documento('Plano de evacuación'), ...NORTE },
  ],
]);

/** La que tendría que estar limpia y no lo está, como si la limpieza hubiera estado apagada. */
const SIN_LIMPIAR = '2025-12-03 08:55';
const LIMPIAS_HASTA = momento('2025-12-28 00:00');

/** Las que juntan intentos: cuándo fue el primero y el último, cuántos y de qué. */
const JUNTOS = [
  ['2026-12-19 02:00', '2026-12-19 04:00', 340, 'bloqueo-de-ingreso'],
  ['2026-11-27 02:59', '2026-11-27 03:40', 295, 'ingresos-fallidos-de-un-usuario'],
  ['2026-11-30 01:15', '2026-11-30 05:20', 300, 'ingresos-fallidos-de-nadie'],
] as const;

function momento(enArgentina: string): Date {
  return new Date(`${enArgentina.replace(' ', 'T')}:00-03:00`);
}

function quienEs(quien: Ejemplo[1]): Quien {
  if (quien === 'sistema') return { autor: 'sistema' };
  return quien === 'nadie' ? { autor: 'sin-usuario' } : { autor: 'usuario', ...quien };
}

/** Las entradas de ejemplo. Cada una lleva siempre el mismo identificador y la misma fecha. */
export function entradasDeEjemplo(): FilaNueva[] {
  const comunes = [...EJEMPLOS, ...DE_RUTINA].map(
    ([cuando, quien, origen, anotacion], i): FilaNueva => {
      const fila = {
        ...armarFila({ quien: quienEs(quien), origen }, anotacion),
        id: id(1_000 + i),
        cuando: momento(cuando),
      };
      if (fila.cuando >= LIMPIAS_HASTA || fila.esFirma || cuando === SIN_LIMPIAR) return fila;
      // La limpieza pasó al día siguiente de cumplir los 12 meses.
      const limpiadaEl = new Date(fila.cuando);
      limpiadaEl.setUTCFullYear(limpiadaEl.getUTCFullYear() + 1);
      limpiadaEl.setUTCDate(limpiadaEl.getUTCDate() + 1);
      return { ...fila, ip: null, navegador: null, sistema: null, limpiadaEl };
    },
  );
  const juntos = JUNTOS.map(([primero, ultimo, intentos, accion], i): FilaNueva => ({
    ...comienzoDeLaFila(accion, { quien: { autor: 'sin-usuario' }, origen: AFUERA }, {}),
    ...(accion === 'ingresos-fallidos-de-un-usuario' && {
      cosa: 'usuario',
      cosaId: PEDRO.id,
      cosaNombre: PEDRO.nombre,
    }),
    id: id(2_000 + i),
    cuando: momento(primero),
    intentos,
    ultimoIntento: momento(ultimo),
    pedido: id(2_100 + i),
    orden: 0,
  }));
  return [...comunes, ...juntos];
}

export const actividadFicticia: DatosFicticios = {
  nombre: 'registro de actividad',
  async cargar(base) {
    await base.insert(actividad).values(entradasDeEjemplo());
  },
};
