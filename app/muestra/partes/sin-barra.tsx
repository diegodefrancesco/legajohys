import { MarcoSinBarra } from '@/componentes/marco/sin-barra';
import { Campo } from '@/componentes/piezas/campo';
import { consultoraDe, ICONOS, type Opciones, varianteDe } from '../ejemplos';
import estilos from '../muestra.module.css';
import { ControlesDeUnaParte } from '../selector';
import { ContenidoLargo } from './contenido-largo';
import { Variantes } from './variantes';

export function SinBarra({ opciones }: { opciones: Opciones }) {
  return (
    <MarcoSinBarra consultora={consultoraDe(varianteDe(opciones))} iconos={ICONOS}>
      <div className={estilos.pila}>
        <h1>Marco sin barra</h1>
        <ControlesDeUnaParte />
        <Variantes parte="sin-barra" />
        <Campo nombre="Un campo para escribir" name="ejemplo" autoComplete="off" />
        <ContenidoLargo />
      </div>
    </MarcoSinBarra>
  );
}
