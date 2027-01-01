import { esFecha } from '../fechas';
import { type Clase, esClase } from './clases';

/** Lo que se puede pedir en la dirección de la pantalla, además de la página. */
export type Filtros = {
  /** El primer día y el último, como «2027-08-14». */
  desde?: string;
  hasta?: string;
  /** El identificador de un usuario, `sistema` o `sin-usuario`. */
  quien?: string;
  clase?: Clase;
};

type Direccion = Readonly<Record<string, string | string[] | undefined>>;

const ID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

/** Lee los filtros de la dirección. Uno repetido o mal escrito se ignora. */
export function leerFiltros(direccion: Direccion): Filtros {
  const uno = (nombre: string, sirve: (texto: string) => boolean) => {
    const valor = direccion[nombre];
    return typeof valor === 'string' && sirve(valor) ? valor : undefined;
  };
  return {
    desde: uno('desde', esFecha),
    hasta: uno('hasta', esFecha),
    quien: uno('quien', (texto) => ['sistema', 'sin-usuario'].includes(texto) || ID.test(texto)),
    clase: uno('clase', esClase) as Clase | undefined,
  };
}

/** Qué hay que corregir en los filtros, o nada. */
export function errorDeFechas({ desde, hasta }: Filtros): string | undefined {
  return desde && hasta && hasta < desde ? '«Hasta» no puede ser anterior a «Desde».' : undefined;
}
