/**
 * Las cosas que llevan nombre en el registro, y cómo se las nombra. Lo que se anota no se puede
 * borrar: ante la duda, una cosa nueva va en la lista de las que no lo llevan.
 */
export const COSAS_CON_NOMBRE = {
  usuario: (nombre: string) => `el usuario ${nombre}`,
  grupo: (nombre: string) => `el grupo ${nombre}`,
  empresa: (nombre: string) => nombre,
  lugar: (nombre: string) => nombre,
  sector: (nombre: string) => `el sector ${nombre}`,
  equipo: (nombre: string) => `el equipo ${nombre}`,
  plantilla: (nombre: string) => `la plantilla ${nombre}`,
} as const;

/** Las que pueden nombrar a una persona: se anota solo de qué clase son. */
export const COSAS_SIN_NOMBRE = {
  trabajador: 'un trabajador',
  accion: 'una acción',
  vencimiento: 'un vencimiento',
  borrador: 'un borrador',
  visita: 'una constancia de visita',
  checklist: 'un checklist',
} as const;

type ConNombre = keyof typeof COSAS_CON_NOMBRE;
type SinNombre = keyof typeof COSAS_SIN_NOMBRE;
export type ClaseDeCosa = ConNombre | SinNombre | 'documento';

/** Sobre qué se hizo algo. */
export type Cosa =
  | { clase: ConNombre; id: string; nombre: string; tipo?: never }
  /** De un documento va su tipo, y nunca su detalle, que es un texto libre. */
  | { clase: 'documento'; id: string; tipo: string; nombre?: never }
  | { clase: SinNombre; id: string; nombre?: never; tipo?: never };

/** El nombre que se guarda. Si trae uno que no corresponde, no se anota nada. */
export function nombreDeLaCosa(cosa: Cosa): string | null {
  // Lo que llega de afuera del programa puede traer otra cosa que la que dicen los tipos.
  const { clase, nombre, tipo } = cosa as { clase: string; nombre?: string; tipo?: string };
  if (Object.hasOwn(COSAS_CON_NOMBRE, clase)) {
    if (!nombre || tipo !== undefined) throw new Error(`«${clase}» lleva su nombre, y nada más.`);
    return nombre;
  }
  if (clase === 'documento') {
    if (!tipo || nombre !== undefined) throw new Error('Un documento lleva su tipo, y nada más.');
    return tipo;
  }
  if (!Object.hasOwn(COSAS_SIN_NOMBRE, clase)) throw new Error('Esa clase de cosa no existe.');
  if (nombre !== undefined || tipo !== undefined) {
    throw new Error(`«${clase}» puede nombrar a una persona, y por eso no lleva nombre.`);
  }
  return null;
}

/** Cómo se la nombra en una frase: «el equipo Matafuego 12», «un trabajador». */
export function textoDeLaCosa(clase: string, nombre: string | null): string {
  if (clase === 'documento') return nombre ? `un documento: ${nombre}` : 'un documento';
  if (Object.hasOwn(COSAS_SIN_NOMBRE, clase)) return COSAS_SIN_NOMBRE[clase as SinNombre];
  if (nombre && Object.hasOwn(COSAS_CON_NOMBRE, clase)) {
    return COSAS_CON_NOMBRE[clase as ConNombre](nombre);
  }
  return 'algo';
}
