import type { Clase } from './clases';

/** Un dato propio de una acción. No hay uno para textos libres, a propósito. */
type DatoPropio = { nombre: string; tipo: 'si-no' | 'correos' };

type Accion = {
  clase: Clase;
  /** Lo que hizo, después de quién fue. `{cosa}` es sobre qué, y toda la que la lleva la pide. */
  frase: string;
  datos?: Readonly<Record<string, DatoPropio>>;
  /** Las firmas conservan para siempre desde dónde se hicieron. */
  firma?: true;
  /** La línea que va sumando intentos. Se anota solo con `sumarIntento`. */
  bloqueo?: true;
};

/**
 * Todo lo que se puede anotar. Cada módulo suma acá lo suyo: lo que no está no se puede anotar.
 * El código queda guardado para siempre: no se cambia ni se borra, aunque deje de usarse.
 */
export const ACCIONES = {
  ingresar: { clase: 'acceso', frase: 'ingresó' },
  'ingreso-fallido': { clase: 'acceso', frase: 'intentó ingresar, con una contraseña equivocada' },
  'bloqueo-de-ingreso': {
    clase: 'acceso',
    frase: 'intentos de ingresar durante un bloqueo',
    bloqueo: true,
  },
  // Las tres que siguen no dicen que fue ese usuario: no se sabe quién probaba.
  'ingreso-fallido-de-un-usuario': {
    clase: 'acceso',
    frase: 'intentó ingresar como {cosa}, y no pudo',
  },
  'ingresos-fallidos-de-un-usuario': {
    clase: 'acceso',
    frase: 'intentos de ingresar como {cosa}',
    bloqueo: true,
  },
  'ingresos-fallidos-de-nadie': {
    clase: 'acceso',
    frase: 'intentos de ingresar con datos que no son de ningún usuario',
    bloqueo: true,
  },
  'entrar-con-emergencia': { clase: 'acceso', frase: 'entró con la clave de emergencia' },
  'acceso-negado': { clase: 'acceso', frase: 'intentó abrir {cosa}, y no tiene acceso' },
  'entrar-a-la-consulta': { clase: 'acceso', frase: 'entró a la página de consulta' },

  'descargar-documento': { clase: 'descarga', frase: 'descargó {cosa}' },
  'descargar-plan-de-accion': {
    clase: 'descarga',
    frase: 'descargó el PDF del plan de acción',
    datos: { conFirma: { nombre: 'Con la firma del responsable', tipo: 'si-no' } },
  },
  'descargar-copia': { clase: 'descarga', frase: 'descargó la copia de seguridad de {cosa}' },

  'crear-instalacion': {
    clase: 'cambio',
    frase: 'creó la instalación, como primer propietario',
  },
  'cambiar-contrasena-por-correo': {
    clase: 'cambio',
    frase: 'cambió su contraseña, con un enlace por correo',
  },
  crear: { clase: 'cambio', frase: 'creó {cosa}' },
  'subir-documento': { clase: 'cambio', frase: 'subió {cosa}' },
  modificar: { clase: 'cambio', frase: 'modificó {cosa}' },
  archivar: { clase: 'cambio', frase: 'archivó {cosa}' },
  reactivar: { clase: 'cambio', frase: 'reactivó {cosa}' },
  'sacar-de-servicio': { clase: 'cambio', frase: 'sacó de servicio {cosa}' },
  firmar: { clase: 'cambio', frase: 'firmó {cosa}', firma: true },
  'mandar-constancia': {
    clase: 'cambio',
    frase: 'mandó por correo {cosa}',
    datos: { correos: { nombre: 'Se mandó a', tipo: 'correos' } },
  },

  borrar: { clase: 'borrado', frase: 'borró {cosa}' },
  anular: { clase: 'borrado', frase: 'anuló {cosa}' },
  descartar: { clase: 'borrado', frase: 'descartó {cosa}' },
  'eliminar-empresa': {
    clase: 'borrado',
    frase: 'eliminó definitivamente {cosa}',
    datos: { sinCopiaAlDia: { nombre: 'Sin una copia de seguridad al día', tipo: 'si-no' } },
  },
} as const satisfies Record<string, Accion>;

type Acciones = typeof ACCIONES;
export type CodigoDeAccion = keyof Acciones;

export type AccionDeBloqueo = {
  [A in CodigoDeAccion]: Acciones[A] extends { bloqueo: true } ? A : never;
}[CodigoDeAccion];

export type AccionComun = Exclude<CodigoDeAccion, AccionDeBloqueo>;

export type LlevaCosa<A extends CodigoDeAccion> =
  Acciones[A]['frase'] extends `${string}{cosa}${string}` ? true : false;

type ValorDe<Tipo> = Tipo extends 'si-no' ? boolean : readonly string[];

/** Los datos propios que pide una acción, o nada. */
export type DatosDe<A extends CodigoDeAccion> = Acciones[A] extends { datos: infer D }
  ? { [Dato in keyof D]: D[Dato] extends { tipo: infer T } ? ValorDe<T> : never }
  : undefined;

/** Una acción de la lista. `undefined` si no está, como una que anotó una versión más nueva. */
export function accionDe(codigo: string): Accion | undefined {
  return Object.hasOwn(ACCIONES, codigo) ? ACCIONES[codigo as CodigoDeAccion] : undefined;
}

const CORREO = /^[^\s@,;<>]+@[^\s@,;<>]+$/;

/** Comprueba que estén los datos que la acción declaró, y ninguno más. */
export function datosParaGuardar(
  codigo: string,
  datos: Readonly<Record<string, unknown>> = {},
): Record<string, boolean | readonly string[]> | null {
  const declarados = accionDe(codigo)?.datos ?? {};
  for (const dato of Object.keys(datos)) {
    if (!Object.hasOwn(declarados, dato)) {
      throw new Error(`La acción «${codigo}» no declaró uno de los datos que trae.`);
    }
  }
  const guardados = Object.entries(declarados).map(([dato, { tipo }]) => {
    const valor = datos[dato];
    const sirve =
      tipo === 'si-no'
        ? typeof valor === 'boolean'
        : Array.isArray(valor) &&
          valor.length > 0 &&
          valor.every((uno) => typeof uno === 'string' && CORREO.test(uno));
    if (!sirve) throw new Error(`A la acción «${codigo}» le falta «${dato}», o no es válido.`);
    return [dato, valor as boolean | readonly string[]] as const;
  });
  return guardados.length > 0 ? Object.fromEntries(guardados) : null;
}
