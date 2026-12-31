import { MarcoSinEncabezado } from '@/componentes/marco/sin-encabezado';
import { consultoraDe, type Opciones, varianteDe } from '../ejemplos';
import estilos from '../muestra.module.css';
import { ControlesDeUnaParte } from '../selector';
import { EjemploDeAviso, EjemploDeBorrar } from './ejemplos-que-andan';
import { FormularioDeEjemplo } from './formulario-de-ejemplo';
import { Variantes } from './variantes';

export function SinEncabezado({ opciones }: { opciones: Opciones }) {
  return (
    <MarcoSinEncabezado consultora={consultoraDe(varianteDe(opciones))}>
      <div className={estilos.pila}>
        <h1>Marco sin encabezado</h1>
        <ControlesDeUnaParte />
        <Variantes parte="sin-encabezado" />
        <FormularioDeEjemplo />
        <div className={estilos.fila}>
          <EjemploDeAviso />
          <EjemploDeBorrar />
        </div>
      </div>
    </MarcoSinEncabezado>
  );
}
