let ultimoMomento = -1;
let contador = 0;

/**
 * Genera un identificador nuevo: un UUID v7. Anda igual en la pantalla y en el servidor.
 *
 * Los que salen del mismo lugar quedan en orden, también dentro del mismo milisegundo o si
 * el reloj se atrasa. No sirve como clave secreta, porque en parte se puede predecir, ni
 * como fecha, porque sale del reloj del aparato.
 */
export function nuevoId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const ahora = Date.now();

  if (ahora > ultimoMomento) {
    ultimoMomento = ahora;
    // Empieza en un número al azar de la mitad de abajo, y así queda lugar para seguir contando.
    contador = ((bytes[6]! << 8) | bytes[7]!) & 0x7ff;
  } else {
    contador += 1;
    if (contador > 0xfff) {
      ultimoMomento += 1;
      contador = 0;
    }
  }

  // Los primeros 48 bits son el momento, en milisegundos.
  for (let i = 0, resto = ultimoMomento; i < 6; i += 1) {
    bytes[5 - i] = resto % 256;
    resto = Math.floor(resto / 256);
  }
  bytes[6] = 0x70 | (contador >> 8); // versión 7
  bytes[7] = contador & 0xff;
  bytes[8] = 0x80 | (bytes[8]! & 0x3f); // variante

  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join('-');
}
