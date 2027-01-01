import { ChevronDown, TriangleAlert } from 'lucide-react';
import { type ComponentProps, type ReactNode, useId } from 'react';
import estilos from './campo.module.css';

type Comunes = {
  nombre: string;
  obligatorio?: boolean;
  /** Qué va en el campo, si el nombre no alcanza. Queda siempre a la vista. */
  ayuda?: string;
  /** Qué hay que corregir. Queda al lado del campo mientras se lo pase. */
  error?: string;
};

type DeLaCaja = Pick<
  ComponentProps<'input'>,
  'id' | 'className' | 'aria-required' | 'aria-invalid' | 'aria-describedby'
>;

type PropsDe<Caja extends 'input' | 'select'> = Comunes &
  Omit<ComponentProps<Caja>, 'className' | 'style' | 'id' | 'required'>;

/** Se escribe. También para una fecha, con `type="date"`: abre el calendario del aparato. */
export function Campo({ nombre, obligatorio, ayuda, error, ...resto }: PropsDe<'input'>) {
  return (
    <ConNombre nombre={nombre} obligatorio={obligatorio} ayuda={ayuda} error={error}>
      {(comunes) => <input {...resto} {...comunes} />}
    </ConNombre>
  );
}

/** Se elige una de muchas, que van como `<option>`. Si son pocas, van `Opciones`. */
export function Desplegable({ nombre, obligatorio, ayuda, error, ...resto }: PropsDe<'select'>) {
  return (
    <ConNombre nombre={nombre} obligatorio={obligatorio} ayuda={ayuda} error={error}>
      {(comunes) => (
        <div className={estilos.desplegable}>
          <select {...resto} {...comunes} />
          <ChevronDown />
        </div>
      )}
    </ConNombre>
  );
}

/** Lo que llevan todos: el nombre arriba y, abajo, la ayuda y lo que haya que corregir. */
export function ConNombre({
  nombre,
  obligatorio = false,
  ayuda,
  error,
  children,
}: Comunes & { children: (comunes: DeLaCaja) => ReactNode }) {
  const id = useId();
  const idDeLaAyuda = `${id}-ayuda`;
  const idDelError = `${id}-error`;
  const describen = [error && idDelError, ayuda && idDeLaAyuda].filter(Boolean).join(' ');
  return (
    <div className={estilos.campo}>
      <label className={estilos.nombre} htmlFor={id}>
        {nombre}
        {obligatorio && <small> (obligatorio)</small>}
      </label>
      {children({
        id,
        className: estilos.caja,
        // Sin «required»: el navegador mostraría su propio cartel, que se va solo.
        'aria-required': obligatorio || undefined,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': describen || undefined,
      })}
      {ayuda && <small id={idDeLaAyuda}>{ayuda}</small>}
      {error && (
        <p id={idDelError} className={estilos.error}>
          <TriangleAlert />
          <span>
            <span className="solo-para-escuchar">Error: </span>
            {error}
          </span>
        </p>
      )}
    </div>
  );
}
