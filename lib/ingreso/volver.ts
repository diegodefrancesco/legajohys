const INICIO = '/';

/**
 * A dónde ir después de ingresar: a la pantalla que se había pedido, solo si es de LegajoHYS. Con
 * cualquier otra cosa, al inicio. Así nadie arma un enlace que lleve de acá a otro sitio.
 */
export function direccionParaVolver(pedida: unknown): string {
  if (typeof pedida !== 'string' || !pedida.startsWith('/') || pedida.length > 2_000) return INICIO;
  const AFUERA = 'https://legajohys.invalid';
  if (!URL.canParse(pedida, AFUERA)) return INICIO;
  const { origin, pathname, search } = new URL(pedida, AFUERA);
  // «/.//otro» queda como «//otro», que para el navegador es otro sitio.
  if (origin !== AFUERA || pathname.startsWith('//') || pathname === '/ingresar') return INICIO;
  return `${pathname}${search}`;
}

/** La dirección del ingreso, que después lleva a la que se había pedido. */
export function ingresoParaVolver(pedida: string | null): string {
  const volver = direccionParaVolver(pedida);
  return volver === INICIO ? '/ingresar' : `/ingresar?${new URLSearchParams({ volver })}`;
}
