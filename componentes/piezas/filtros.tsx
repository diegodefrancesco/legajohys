'use client';

import { type SubmitEvent, useState, useTransition } from 'react';
import { Fila } from './acomodar';
import { Boton } from './boton';
import { Campo, Desplegable } from './campo';
import { useIrA } from './enlace';
import estilos from './filtros.module.css';

export type CampoDeFiltro = {
  /** Lo que lee la persona. */
  nombre: string;
  /** Cómo se llama en la dirección de la página. */
  en: string;
  /** El que está puesto. */
  valor?: string;
  /** Qué hay que corregir. */
  error?: string;
} & (
  | { tipo: 'fecha' }
  /** `todos` es la opción que no filtra. Las demás van con un código o un identificador. */
  | { tipo: 'lista'; todos: string; opciones: readonly { valor: string; texto: string }[] }
);

type Props = {
  /** Qué se filtra. Lo dice el lector de pantalla. */
  nombre: string;
  /** La de la pantalla, sin ningún filtro. */
  direccion: string;
  campos: readonly CampoDeFiltro[];
};

const ponerLosDe = (campos: readonly CampoDeFiltro[]) =>
  Object.fromEntries(campos.map(({ en, valor }) => [en, valor ?? '']));

/**
 * Los filtros de una lista. Quedan en la dirección de la página, y por eso siguen puestos al
 * volver atrás o recargar. Nunca llevan un nombre ni un correo: la dirección queda guardada en
 * el navegador y en el hosting. Filtrar vuelve a la primera página.
 */
export function Filtros({ nombre, direccion, campos }: Props) {
  const irA = useIrA();
  const [filtrando, empezar] = useTransition();
  const [valores, setValores] = useState(() => ponerLosDe(campos));
  const [aMedias, setAMedias] = useState<readonly string[]>([]);
  // Al sacarlos, los campos se dibujan de nuevo: así se va también una fecha a medio escribir.
  const [vuelta, setVuelta] = useState(0);

  // Si cambiaron los de la dirección, como al volver atrás, se muestran esos.
  const puestos = JSON.stringify(ponerLosDe(campos));
  const [anteriores, setAnteriores] = useState(puestos);
  if (puestos !== anteriores) {
    setAnteriores(puestos);
    setValores(ponerLosDe(campos));
    setAMedias([]);
  }

  function filtrar(evento: SubmitEvent<HTMLFormElement>) {
    evento.preventDefault();
    // Una fecha a medio escribir llega vacía: sin esto, se filtraría sin ella y sin avisar.
    const incompletas = [...evento.currentTarget.elements].flatMap((uno) =>
      uno instanceof HTMLInputElement && uno.validity.badInput ? [uno.name] : [],
    );
    setAMedias(incompletas);
    if (incompletas.length > 0) return;
    const elegidos = new URLSearchParams(Object.entries(valores).filter(([, valor]) => valor));
    empezar(() => irA(elegidos.size > 0 ? `${direccion}?${elegidos}` : direccion));
  }

  function sacar() {
    setVuelta(vuelta + 1);
    setAMedias([]);
    // Si hay alguno puesto, los campos se vacían cuando cambia la lista, y no antes.
    if (campos.some(({ valor }) => valor)) empezar(() => irA(direccion));
    else setValores(ponerLosDe(campos));
  }

  return (
    <form className={estilos.filtros} aria-label={nombre} onSubmit={filtrar} noValidate>
      <div className={estilos.campos}>
        {campos.map((campo) => {
          const comunes = {
            nombre: campo.nombre,
            name: campo.en,
            value: valores[campo.en] ?? '',
            error: aMedias.includes(campo.en) ? 'Completá la fecha.' : campo.error,
            onChange: ({ target }: { target: { value: string } }) =>
              setValores((eran) => ({ ...eran, [campo.en]: target.value })),
          };
          if (campo.tipo === 'fecha')
            return <Campo key={`${campo.en}-${vuelta}`} {...comunes} type="date" />;
          return (
            <Desplegable key={campo.en} {...comunes}>
              <option value="">{campo.todos}</option>
              {campo.opciones.map(({ valor, texto }) => (
                <option key={valor} value={valor}>
                  {texto}
                </option>
              ))}
            </Desplegable>
          );
        })}
      </div>
      <Fila>
        <Boton type="submit" tipo="principal" trabajando={filtrando}>
          Filtrar
        </Boton>
        <Boton onClick={sacar}>Sacar los filtros</Boton>
      </Fila>
    </form>
  );
}
