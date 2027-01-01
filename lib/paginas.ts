/** Cuántos renglones entran en cada página de una lista. */
export const POR_PAGINA = 25;

export function cuantasPaginas(total: number): number {
  return Math.max(1, Math.ceil(total / POR_PAGINA));
}

/** La que se pidió en la dirección. Si no existe, la más cercana. */
export function paginaPedida(pedida: string | string[] | undefined, total: number): number {
  const numero = typeof pedida === 'string' && /^\d{1,9}$/.test(pedida) ? Number(pedida) : 1;
  return Math.min(Math.max(numero, 1), cuantasPaginas(total));
}

/** La primera, la última y las vecinas de la actual. `null` es un salto. */
export function paginasALaVista(pagina: number, ultima: number): (number | null)[] {
  const vistas = [1, pagina - 1, pagina, pagina + 1, ultima].filter(
    (una, i, todas) => una >= 1 && una <= ultima && todas.indexOf(una) === i,
  );
  return vistas.flatMap((una, i) => {
    const falta = una - (vistas[i - 1] ?? 0) - 1;
    if (falta === 0) return [una];
    // Un salto de una sola ocupa lo mismo que mostrarla.
    return [falta === 1 ? una - 1 : null, una];
  });
}
