import { MarcoSinEncabezado } from '@/componentes/marco/sin-encabezado';
import { Fila, Pila } from '@/componentes/piezas/acomodar';
import { consultoraDe, type Opciones, varianteDe } from '../ejemplos';
import { ControlesDeUnaParte } from '../selector';
import { EjemploDeAviso, EjemploDeBorrar } from './ejemplos-que-andan';
import { FormularioDeEjemplo } from './formulario-de-ejemplo';
import { Variantes } from './variantes';

export function SinEncabezado({ opciones }: { opciones: Opciones }) {
  return (
    <MarcoSinEncabezado ancho consultora={consultoraDe(varianteDe(opciones))}>
      <Pila>
        <h1>Marco sin encabezado</h1>
        <ControlesDeUnaParte />
        <Variantes parte="sin-encabezado" />
        <FormularioDeEjemplo />
        <Fila>
          <EjemploDeAviso />
          <EjemploDeBorrar />
        </Fila>
      </Pila>
    </MarcoSinEncabezado>
  );
}
