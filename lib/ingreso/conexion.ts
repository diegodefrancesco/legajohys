import { isIPv4, isIPv6 } from 'node:net';

/**
 * Cómo se reconoce una conexión a internet para contar sus errores. En la versión nueva (IPv6),
 * una casa tiene muchísimas direcciones, y se cuentan todas como una. Sin IP no se sabe cuál es.
 */
export function conexionDe(ip: string | null): string | null {
  if (!ip) return null;
  if (!isIPv6(ip)) return ip;
  const grupos = gruposDe(ip);
  // Una IPv4 escrita adentro de una IPv6, como «::ffff:203.0.113.10».
  if (grupos.slice(0, 5).every((uno) => uno === 0) && grupos[5] === 0xffff) {
    const ipv4 = [grupos[6]!, grupos[7]!].flatMap((uno) => [uno >> 8, uno & 0xff]).join('.');
    if (isIPv4(ipv4)) return ipv4;
  }
  return `${grupos
    .slice(0, 4)
    .map((uno) => uno.toString(16))
    .join(':')}::/64`;
}

/** Los ocho grupos de una IPv6, con los que «::» deja sin escribir. */
function gruposDe(ip: string): number[] {
  // La dirección de un sitio la empareja: todo en grupos, también la parte de una IPv4.
  const pareja = new URL(`http://[${ip}]`).hostname.slice(1, -1);
  const [antes = '', despues] = pareja.split('::');
  const leer = (parte: string) => (parte ? parte.split(':').map((uno) => parseInt(uno, 16)) : []);
  if (despues === undefined) return leer(antes);
  const [primeros, ultimos] = [leer(antes), leer(despues)];
  const faltan = 8 - primeros.length - ultimos.length;
  return [...primeros, ...Array<number>(faltan).fill(0), ...ultimos];
}
