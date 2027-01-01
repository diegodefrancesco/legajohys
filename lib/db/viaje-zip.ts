/**
 * Dónde viaja cada tabla al bajar las copias de seguridad:
 * - `empresa`: en el ZIP de cada empresa.
 * - `general`: en el ZIP general.
 * - `no-viaja`: en ninguno, y hay que decir por qué.
 */
export type Viaje =
  { viaja: 'empresa' } | { viaja: 'general' } | { viaja: 'no-viaja'; motivo: string };

/** Toda tabla nueva se anota acá. Si falta, las pruebas fallan. */
export const viajeEnElZip: Record<string, Viaje> = {
  // Nombra a todos los clientes y lleva las IP: en el de una empresa no va.
  actividad: { viaja: 'general' },
  configuracion: { viaja: 'general' },
  usuarios: { viaja: 'general' },
  claves: {
    viaja: 'no-viaja',
    motivo: 'Son las contraseñas: un secreto. En una instalación nueva, cada uno elige otra.',
  },
  sesiones: {
    viaja: 'no-viaja',
    motivo: 'Una sesión abierta no sirve en otra instalación.',
  },
  enlaces: {
    viaja: 'no-viaja',
    motivo: 'Sirven para cambiar una contraseña, y duran una hora.',
  },
  frenos: {
    viaja: 'no-viaja',
    motivo: 'Cuenta los errores de cada conexión, y dura una hora.',
  },
  intentos: {
    viaja: 'no-viaja',
    motivo: 'Cuenta los errores de la última hora.',
  },
  lineas_de_intentos: {
    viaja: 'no-viaja',
    motivo: 'Dice a qué línea del registro se suma cada intento, y dura un día.',
  },
  emergencias_usadas: {
    viaja: 'no-viaja',
    motivo: 'Son claves ya usadas de este hosting: un secreto.',
  },
  correos_de_prueba: {
    viaja: 'no-viaja',
    motivo: 'Se llena solo en una instalación de prueba.',
  },
  'drizzle.__drizzle_migrations': {
    viaja: 'no-viaja',
    motivo: 'Dice qué cambios de la base ya se aplicaron, y cada instalación arma la suya.',
  },
};

/** Compara la lista con las tablas que hay de verdad. Devuelve los problemas, o nada. */
export function revisarViaje(
  tablas: { esquema: string; nombre: string }[],
  lista: Record<string, Viaje> = viajeEnElZip,
): string[] {
  const reales = tablas.map(({ esquema, nombre }) =>
    esquema === 'public' ? nombre : `${esquema}.${nombre}`,
  );
  return [
    ...reales
      .filter((tabla) => !Object.hasOwn(lista, tabla))
      .map((tabla) => `La tabla ${tabla} no dice si viaja en el ZIP.`),
    ...Object.keys(lista)
      .filter((tabla) => !reales.includes(tabla))
      .map((tabla) => `La lista nombra la tabla ${tabla}, que no existe.`),
    ...Object.entries(lista)
      .filter(([, viaje]) => viaje.viaja === 'no-viaja' && !viaje.motivo.trim())
      .map(([tabla]) => `La tabla ${tabla} no viaja, y falta el motivo.`),
  ];
}
