'use client';

import { Eye, EyeOff } from 'lucide-react';
import { type ComponentProps, useState } from 'react';
import { Campo, ConNombre } from './campo';
import estilos from './campo.module.css';

const SUGERENCIA =
  'Lo mejor es una frase de tres o cuatro palabras que no tengan que ver entre sí. Tiene que tener 8 caracteres o más.';

type Props = Omit<ComponentProps<typeof Campo>, 'type' | 'autoComplete'> & {
  /** Para qué es: entrar con la de siempre, elegir una, o una clave que no es de nadie. */
  para: 'entrar' | 'elegir' | 'clave';
};

/** Lo que reconoce el gestor de contraseñas, para completarla o para ofrecer guardarla. */
const LLENADO = { entrar: 'current-password', elegir: 'new-password', clave: 'off' };

/** Una contraseña o una clave: tapada, con un botón para verla. Se escribe una sola vez. */
export function CampoDeContrasena({
  para,
  nombre,
  obligatorio,
  ayuda = para === 'elegir' ? SUGERENCIA : undefined,
  error,
  ...resto
}: Props) {
  const [seVe, setSeVe] = useState(false);
  const Ojo = seVe ? EyeOff : Eye;
  const accion = `${seVe ? 'Tapar' : 'Ver'}: ${nombre}`;
  return (
    <ConNombre nombre={nombre} obligatorio={obligatorio} ayuda={ayuda} error={error}>
      {(comunes) => (
        <div className={estilos['con-boton']}>
          <input
            {...resto}
            {...comunes}
            type={seVe ? 'text' : 'password'}
            autoComplete={LLENADO[para]}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
          />
          <button
            type="button"
            className="solo-icono"
            aria-label={accion}
            title={seVe ? 'Tapar' : 'Ver'}
            onClick={() => setSeVe(!seVe)}
          >
            <Ojo />
          </button>
        </div>
      )}
    </ConNombre>
  );
}
