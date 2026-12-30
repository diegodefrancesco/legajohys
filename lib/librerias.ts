import { spawnSync } from 'node:child_process';

/** Una falla conocida que se acepta por un tiempo, porque todavía no tiene corrección. */
export type Excepcion = { codigo: string; motivo: string; vence: string };

type Falla = { codigo: string; gravedad: string; libreria: string; titulo: string };

// Las demás, también una gravedad que no se conozca, frenan.
const NO_FRENAN = new Set(['info', 'low', 'moderate']);

const EN_ESPANOL: Record<string, string> = {
  info: 'informativa',
  low: 'baja',
  moderate: 'moderada',
  high: 'alta',
  critical: 'crítica',
};

/** Pregunta qué fallas conocidas tienen las librerías instaladas. */
export function consultarFallas(comando = 'pnpm audit --json'): string {
  // Si no se amplía el límite, Node corta la respuesta al pasar 1 MB, y no se puede leer.
  const maxBuffer = 64 * 1024 * 1024;
  return spawnSync(comando, { shell: true, encoding: 'utf8', maxBuffer }).stdout;
}

/**
 * Lee lo que contestó la búsqueda de fallas y dice qué frena y qué solo se avisa. Si la
 * respuesta no se entiende, frena: no saber no es lo mismo que no tener fallas.
 */
export function revisarLibrerias({
  respuesta,
  excepciones,
  hoy,
}: {
  respuesta: string;
  excepciones: unknown;
  /** La fecha de hoy, como 2030-12-31. */
  hoy: string;
}): { frenan: string[]; avisos: string[] } {
  const frenan: string[] = [];
  const avisos: string[] = [];

  const vigentes = new Set<string>();
  if (!Array.isArray(excepciones)) {
    frenan.push('El archivo de excepciones tiene que ser una lista.');
  } else {
    for (const excepcion of excepciones as Partial<Excepcion>[]) {
      const problema = problemaDe(excepcion, hoy);
      if (problema) frenan.push(problema);
      else vigentes.add(excepcion.codigo!);
    }
  }

  const fallas = leerFallas(respuesta);
  if (!fallas) {
    frenan.push('No se pudo consultar si las librerías tienen fallas conocidas. Probá de nuevo.');
    return { frenan, avisos };
  }

  for (const falla of fallas) {
    const gravedad = EN_ESPANOL[falla.gravedad] ?? falla.gravedad;
    const texto = `${falla.libreria}: falla ${gravedad}, ${falla.codigo}. ${falla.titulo}`;
    if (NO_FRENAN.has(falla.gravedad)) avisos.push(texto);
    else if (vigentes.has(falla.codigo)) avisos.push(`${texto} (con una excepción vigente)`);
    else frenan.push(texto);
  }
  return { frenan, avisos };
}

function problemaDe(excepcion: Partial<Excepcion> | null, hoy: string): string | undefined {
  const { codigo, motivo, vence } = excepcion ?? {};
  const cual = typeof codigo === 'string' && codigo.trim() ? codigo : 'sin código';
  if (cual === 'sin código' || !/^GHSA(-[0-9a-z]{4}){3}$/.test(cual)) {
    return `Excepción ${cual}: falta el código de la falla (GHSA-…), o está mal.`;
  }
  if (typeof motivo !== 'string' || !motivo.trim()) return `Excepción ${cual}: falta el motivo.`;
  if (typeof vence !== 'string' || !esUnaFecha(vence)) {
    return `Excepción ${cual}: falta la fecha en que vence (como 2030-12-31), o está mal.`;
  }
  if (vence < hoy) return `Excepción ${cual}: venció el ${vence}.`;
  return undefined;
}

function esUnaFecha(texto: string): boolean {
  const fecha = new Date(`${texto}T00:00:00Z`);
  return !Number.isNaN(fecha.getTime()) && fecha.toISOString().slice(0, 10) === texto;
}

function leerFallas(respuesta: string): Falla[] | undefined {
  let datos: { advisories?: unknown; metadata?: unknown };
  try {
    datos = JSON.parse(respuesta) as typeof datos;
  } catch {
    return undefined;
  }
  if (!esObjeto(datos) || !esObjeto(datos.advisories) || !esObjeto(datos.metadata)) {
    return undefined;
  }
  return Object.values(datos.advisories as Record<string, Record<string, unknown>>).map(
    (falla) => ({
      codigo: String(falla.github_advisory_id),
      gravedad: String(falla.severity),
      libreria: String(falla.module_name),
      titulo: String(falla.title),
    }),
  );
}

function esObjeto(valor: unknown): valor is object {
  return typeof valor === 'object' && valor !== null;
}
