/** La zona horaria de la instalación. Está solo acá: por ahora es siempre la de Argentina. */
export const ZONA_HORARIA = 'America/Argentina/Buenos_Aires';

// Se arma por partes, y no con el formato de cada idioma: así el servidor y la pantalla escriben
// exactamente lo mismo.
const partes = new Intl.DateTimeFormat('es-AR', {
  timeZone: ZONA_HORARIA,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

function partesDe(momento: Date) {
  const halladas = partes.formatToParts(momento);
  const una = (tipo: Intl.DateTimeFormatPartTypes) =>
    halladas.find(({ type }) => type === tipo)!.value;
  return {
    dia: `${una('day')}/${una('month')}/${una('year')}`,
    hora: `${una('hour')}:${una('minute')}`,
  };
}

/** El día de un momento, como «14/08/2027». */
export function mostrarDia(momento: Date): string {
  return partesDe(momento).dia;
}

/** La hora de un momento, como «23:30». */
export function mostrarHora(momento: Date): string {
  return partesDe(momento).hora;
}

/** El día y la hora de un momento, como «14/08/2027, 23:30». */
export function mostrarMomento(momento: Date): string {
  const { dia, hora } = partesDe(momento);
  return `${dia}, ${hora}`;
}

/** Dice si es una fecha que existe, escrita como «2027-08-14». */
export function esFecha(texto: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto) || texto.startsWith('0000')) return false;
  const momento = new Date(`${texto}T00:00:00Z`);
  return !Number.isNaN(momento.getTime()) && momento.toISOString().startsWith(texto);
}

/** Una fecha sin hora, como un vencimiento: de «2027-08-14» a «14/08/2027». */
export function mostrarFecha(fecha: string): string {
  return fecha.split('-').reverse().join('/');
}

/** Cuándo termina el día de un momento, en la hora de la instalación. */
export function finDelDia(momento: Date): Date {
  const [horas = 0, minutos = 0] = mostrarHora(momento).split(':').map(Number);
  const MINUTO = 60_000;
  const desdeElMinuto = Math.floor(momento.getTime() / MINUTO);
  return new Date((desdeElMinuto + 24 * 60 - (horas * 60 + minutos)) * MINUTO);
}
