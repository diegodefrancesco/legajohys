import { Cargando } from '@/componentes/estados/cargando';
import { NoExiste } from '@/componentes/estados/no-existe';
import { Vacio } from '@/componentes/estados/vacio';
import { DibujoDeLaFranja } from '@/componentes/marco/franja';
import { MarcoSinBarra } from '@/componentes/marco/sin-barra';
import { Boton } from '@/componentes/piezas/boton';
import { Enlace } from '@/componentes/piezas/enlace';
import { consultoraDe, ICONOS, type Opciones, varianteDe } from '../ejemplos';
import estilos from '../muestra.module.css';
import { ControlesDeUnaParte } from '../selector';
import {
  EjemploDeAviso,
  EjemploDeBorrar,
  EjemploDeBorrarQueFalla,
  EjemploDeError,
  EjemploDeFalla,
  EjemploDeVariosAvisos,
} from './ejemplos-que-andan';
import { FormularioDeEjemplo } from './formulario-de-ejemplo';

export function Estados({ opciones }: { opciones: Opciones }) {
  // Falla de verdad en el servidor. Este texto no tiene que llegar nunca al navegador.
  if (opciones.falla === 'servidor') throw new Error('detalle-interno-de-ejemplo');

  return (
    <MarcoSinBarra consultora={consultoraDe(varianteDe(opciones))} iconos={ICONOS}>
      <div className={estilos.pila}>
        <h1>Estados y avisos</h1>
        <ControlesDeUnaParte />

        <h2>Al guardar</h2>
        <FormularioDeEjemplo />
        <div className={estilos.fila}>
          <EjemploDeAviso />
          <EjemploDeVariosAvisos />
          <EjemploDeBorrar />
          <EjemploDeBorrarQueFalla />
        </div>

        <h2>Los estados de una pantalla</h2>
        <div className={estilos.indice}>
          <div className={estilos.tarjeta}>
            <Vacio
              titulo="Todavía no hay documentos"
              detalle="Subí el primero, y su vencimiento va a aparecer en la agenda."
              accion={<Boton tipo="principal">Subir documento</Boton>}
            />
          </div>
          <div className={estilos.tarjeta}>
            <Cargando />
          </div>
          <div className={estilos.tarjeta}>
            <EjemploDeError />
          </div>
          <div className={estilos.tarjeta}>
            <NoExiste />
          </div>
        </div>

        <h2>Sin conexión</h2>
        <DibujoDeLaFranja />

        <h2>Una falla inesperada</h2>
        <div className={estilos.fila}>
          <EjemploDeFalla />
          <Enlace href="/muestra/estados?falla=servidor">Provocar una falla en el servidor</Enlace>
          <Enlace href="/muestra/no-existe">Abrir algo que no existe</Enlace>
        </div>
      </div>
    </MarcoSinBarra>
  );
}
