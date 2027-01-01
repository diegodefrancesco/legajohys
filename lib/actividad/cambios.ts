import { esFecha } from '../fechas';

/** Lo que queda guardado de un dato que cambió. */
export type CambioGuardado =
  | { dato: string; clase: 'fecha' | 'opcion'; antes: string | null; despues: string | null }
  | { dato: string; clase: 'numero'; antes: number | null; despues: number | null }
  | { dato: string; clase: 'si-no'; antes: boolean | null; despues: boolean | null }
  /** Un texto libre: que se modificó, y no qué decía. */
  | { dato: string; clase: 'texto' };

declare const hecho: unique symbol;

/** Un cambio hecho con una de estas funciones. Escrito a mano no se acepta. */
export type Cambio = CambioGuardado & { [hecho]: true };

// Los errores dicen qué dato es, y nunca su valor: pueden terminar en el registro del hosting.

/** Una fecha sin hora, como «2027-08-14». */
export function fecha(dato: string, antes: string | null, despues: string | null): Cambio {
  for (const una of [antes, despues]) {
    if (una !== null && !esFecha(una)) throw new Error(`«${dato}» no es una fecha.`);
  }
  return { dato, clase: 'fecha', antes, despues } as Cambio;
}

export function numero(dato: string, antes: number | null, despues: number | null): Cambio {
  for (const uno of [antes, despues]) {
    if (uno !== null && !Number.isFinite(uno)) throw new Error(`«${dato}» no es un número.`);
  }
  return { dato, clase: 'numero', antes, despues } as Cambio;
}

/**
 * Un estado, o algo que se elige de una lista. Recibe la lista, con el texto que ve la persona en
 * cada opción, y guarda ese texto.
 */
export function opcion<Lista extends Readonly<Record<string, string>>>(
  dato: string,
  antes: (keyof Lista & string) | null,
  despues: (keyof Lista & string) | null,
  lista: Lista,
): Cambio {
  const textoDe = (una: string | null) => {
    if (una === null) return null;
    if (!Object.hasOwn(lista, una)) throw new Error(`«${dato}» tiene una opción que no existe.`);
    return lista[una]!;
  };
  return { dato, clase: 'opcion', antes: textoDe(antes), despues: textoDe(despues) } as Cambio;
}

export function siNo(dato: string, antes: boolean | null, despues: boolean | null): Cambio {
  for (const uno of [antes, despues]) {
    if (uno !== null && typeof uno !== 'boolean') throw new Error(`«${dato}» no es sí o no.`);
  }
  return { dato, clase: 'si-no', antes, despues } as Cambio;
}

/** Un texto libre. No recibe qué decía: alguien pudo escribir ahí el DNI de una persona. */
export function texto(dato: string): Cambio {
  return { dato, clase: 'texto' } as Cambio;
}

/** Lo que se guarda. Los que quedaron igual no van. */
export function cambiosParaGuardar(cambios: readonly Cambio[]): CambioGuardado[] | null {
  const guardados = cambios.flatMap((uno): CambioGuardado[] => {
    if (uno.clase === 'texto') return [{ dato: uno.dato, clase: 'texto' }];
    return uno.antes === uno.despues ? [] : [uno];
  });
  return guardados.length > 0 ? guardados : null;
}
