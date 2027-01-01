import estilos from './datos.module.css';

export type Dato = { nombre: string; valor?: string };

/** Datos para leer, cada uno con su nombre. El que no tiene valor no se dibuja. */
export function Datos({ datos }: { datos: readonly Dato[] }) {
  return (
    <dl className={estilos.datos}>
      {datos.map(
        ({ nombre, valor }) =>
          valor && (
            <div key={nombre}>
              <dt>{nombre}</dt>
              <dd>{valor}</dd>
            </div>
          ),
      )}
    </dl>
  );
}
