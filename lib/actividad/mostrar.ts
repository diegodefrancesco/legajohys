import type { FilaDeActividad } from '../db/tablas';
import { mostrarDia, mostrarFecha, mostrarHora, mostrarMomento } from '../fechas';
import { accionDe } from './acciones';
import type { CambioGuardado } from './cambios';
import { textoDeLaCosa } from './cosas';

export const LEGAJOHYS = 'LegajoHYS';
export const SIN_USUARIO = 'Sin usuario';

export type DatoDeLaEntrada = { nombre: string; valor: string };

/** Una entrada, en palabras, lista para la pantalla. */
export type Entrada = {
  id: string;
  /** Quién fue y qué hizo: «Pedro Ejemplo modificó el equipo Matafuego 12». */
  frase: string;
  /** El lugar y la empresa. Vacío si no es de ninguna. */
  donde: string;
  /** Todo lo demás que se guardó. Lo que no hay no está. */
  datos: DatoDeLaEntrada[];
  cambios: DatoDeLaEntrada[];
};

export function mostrarEntrada(fila: FilaDeActividad): Entrada {
  return {
    id: fila.id,
    frase: fraseDe(fila),
    donde: [fila.lugarNombre, fila.empresaNombre].filter(Boolean).join(', '),
    datos: datosDe(fila),
    cambios: (fila.cambios ?? []).map((uno) => ({
      nombre: uno.dato,
      valor: cambioEnPalabras(uno),
    })),
  };
}

function quienFue({ autor, usuarioNombre }: FilaDeActividad): string {
  if (autor === 'usuario') return usuarioNombre ?? SIN_USUARIO;
  return autor === 'sistema' ? LEGAJOHYS : SIN_USUARIO;
}

function fraseDe(fila: FilaDeActividad): string {
  // Nadie se llama «Sin usuario»: los dos puntos evitan que se lea como un nombre.
  const quien = fila.autor === 'sin-usuario' ? `${SIN_USUARIO}:` : quienFue(fila);
  return `${quien} ${loQueHizo(fila)}`;
}

function loQueHizo({ accion, cosa, cosaNombre, cuando, intentos, ultimoIntento }: FilaDeActividad) {
  // Puede faltar si la anotó una versión más nueva.
  const declarada = accionDe(accion)?.frase ?? 'hizo algo que esta versión de LegajoHYS no conoce';
  const frase = cosa
    ? declarada.replace('{cosa}', () => textoDeLaCosa(cosa, cosaNombre))
    : declarada;
  if (intentos !== null && ultimoIntento !== null) {
    const entre = entreQueHoras(cuando, ultimoIntento);
    if (intentos === 1) return `1 ${frase.replace('intentos', 'intento')}, ${entre}`;
    return `${intentos} ${frase}, ${entre}`;
  }
  return frase;
}

function entreQueHoras(primero: Date, ultimo: Date): string {
  if (mostrarMomento(primero) === mostrarMomento(ultimo)) return `a las ${mostrarHora(primero)}`;
  return mostrarDia(primero) === mostrarDia(ultimo)
    ? `entre las ${mostrarHora(primero)} y las ${mostrarHora(ultimo)}`
    : `entre el ${mostrarMomento(primero)} y el ${mostrarMomento(ultimo)}`;
}

function datosDe(fila: FilaDeActividad): DatoDeLaEntrada[] {
  const declarados = accionDe(fila.accion)?.datos ?? {};
  const propios = Object.entries(fila.datos ?? {}).map(([dato, valor]) => [
    Object.hasOwn(declarados, dato) ? declarados[dato]!.nombre : 'Otro dato',
    valorEnPalabras(valor),
  ]);
  return [
    ['Cuándo', mostrarMomento(fila.cuando)],
    ['Quién', quienFue(fila)],
    ['Lugar', fila.lugarNombre],
    ['Empresa', fila.empresaNombre],
    ['Intentos', fila.intentos?.toString()],
    ['Último intento', fila.ultimoIntento && mostrarMomento(fila.ultimoIntento)],
    ['Lo había cargado', fila.deQuienNombre],
    ['Motivo', fila.motivo],
    ...propios,
    ['IP', fila.ip],
    ['Navegador', fila.navegador],
    ['Sistema', fila.sistema],
    [
      'IP, navegador y sistema',
      fila.limpiadaEl && `Se borraron el ${mostrarDia(fila.limpiadaEl)}, por tener más de 12 meses`,
    ],
  ].flatMap(([nombre, valor]) => (nombre && valor ? [{ nombre, valor }] : []));
}

function cambioEnPalabras(cambio: CambioGuardado): string {
  if (!('antes' in cambio && 'despues' in cambio)) return 'Se modificó';
  const [antes, despues] = [cambio.antes, cambio.despues].map((valor) =>
    cambio.clase === 'fecha' && typeof valor === 'string'
      ? mostrarFecha(valor)
      : valorEnPalabras(valor),
  );
  return `Antes: ${antes}. Ahora: ${despues}`;
}

/** Acepta cualquier valor: el que guardó una versión más nueva no puede hacer fallar la pantalla. */
function valorEnPalabras(valor: unknown): string {
  if (valor === null) return 'vacío';
  if (typeof valor === 'boolean') return valor ? 'Sí' : 'No';
  if (typeof valor === 'number') return valor.toLocaleString('es-AR');
  if (typeof valor === 'string') return valor;
  if (Array.isArray(valor)) return valor.map(valorEnPalabras).join(', ');
  return 'algo que esta versión de LegajoHYS no sabe mostrar';
}
