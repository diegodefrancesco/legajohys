import { TriangleAlert } from 'lucide-react';
import { type ComponentProps, useId } from 'react';
import estilos from './campo.module.css';

type Props = Omit<ComponentProps<'input'>, 'className' | 'style' | 'id' | 'required'> & {
  nombre: string;
  obligatorio?: boolean;
  /** Qué hay que corregir. Queda al lado del campo mientras se lo pase. */
  error?: string;
};

export function Campo({ nombre, obligatorio = false, error, ...resto }: Props) {
  const id = useId();
  const idDelError = `${id}-error`;
  return (
    <div className={estilos.campo}>
      <label className={estilos.nombre} htmlFor={id}>
        {nombre}
        {obligatorio && <span className={estilos.obligatorio}> (obligatorio)</span>}
      </label>
      <input
        {...resto}
        id={id}
        className={estilos.caja}
        // Sin «required»: el navegador mostraría su propio cartel, que se va solo.
        aria-required={obligatorio || undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? idDelError : undefined}
      />
      {error && (
        <p id={idDelError} className={estilos.error}>
          <TriangleAlert size={16} />
          <span>
            <span className="solo-para-escuchar">Error: </span>
            {error}
          </span>
        </p>
      )}
    </div>
  );
}
