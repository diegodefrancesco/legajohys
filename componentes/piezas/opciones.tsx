import type { ComponentProps, ReactNode } from 'react';
import estilos from './opciones.module.css';

type PropsDeOpciones<Valor extends string> = {
  titulo: string;
  /** Distinto para cada grupo de una misma pantalla. */
  name: string;
  opciones: readonly { valor: Valor; texto: string }[];
  elegida: Valor | undefined;
  alElegir: (valor: Valor) => void;
};

/** Se elige una, con todas a la vista. Si son muchas, va `Desplegable`. */
export function Opciones<Valor extends string>({
  titulo,
  name,
  opciones,
  elegida,
  alElegir,
}: PropsDeOpciones<Valor>) {
  return (
    <fieldset className={estilos.grupo}>
      <legend>{titulo}</legend>
      {opciones.map(({ valor, texto }) => (
        <label key={valor} className={estilos.opcion}>
          <input
            type="radio"
            name={name}
            value={valor}
            checked={valor === elegida}
            onChange={() => alElegir(valor)}
          />
          {texto}
        </label>
      ))}
    </fieldset>
  );
}

type PropsDeCasilla = Omit<ComponentProps<'input'>, 'className' | 'style' | 'type'> & {
  children: ReactNode;
  /** Sin el recuadro, para una sola debajo de los campos de un formulario. */
  suelta?: boolean;
};

/** Se marca o no se marca. */
export function Casilla({ children, suelta = false, ...resto }: PropsDeCasilla) {
  return (
    <label className={`${estilos.opcion} ${suelta ? estilos.suelta : ''}`}>
      <input {...resto} type="checkbox" />
      {children}
    </label>
  );
}
