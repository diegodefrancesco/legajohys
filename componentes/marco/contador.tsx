import estilos from './contador.module.css';

/** De 100 en adelante dice «99+». Con cero, nada. */
export function textoDelContador(cuantos: number | undefined): string | undefined {
  if (!cuantos) return undefined;
  return cuantos > 99 ? '99+' : String(cuantos);
}

/** `encima`: sobre la esquina del ícono, cuando no hay lugar al lado. */
export function Contador({ cuantos, encima = false }: { cuantos?: number; encima?: boolean }) {
  const texto = textoDelContador(cuantos);
  return (
    texto && <span className={`${estilos.contador} ${encima ? estilos.encima : ''}`}>{texto}</span>
  );
}
