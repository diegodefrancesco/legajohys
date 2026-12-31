/** De 100 en adelante dice «99+». Con cero, nada. */
export function textoDelContador(cuantos: number | undefined): string | undefined {
  if (!cuantos) return undefined;
  return cuantos > 99 ? '99+' : String(cuantos);
}

export function Contador({ cuantos, className }: { cuantos?: number; className?: string }) {
  const texto = textoDelContador(cuantos);
  return texto && <span className={className}>{texto}</span>;
}
