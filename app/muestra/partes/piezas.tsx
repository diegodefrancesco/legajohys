import { MarcoSinBarra } from '@/componentes/marco/sin-barra';
import { Boton } from '@/componentes/piezas/boton';
import { Campo } from '@/componentes/piezas/campo';
import { Enlace } from '@/componentes/piezas/enlace';
import { Estado } from '@/componentes/piezas/estado';
import { Mensaje } from '@/componentes/piezas/mensaje';
import { consultoraDe, ICONOS, type Opciones, varianteDe } from '../ejemplos';
import estilos from '../muestra.module.css';
import { ControlesDeUnaParte } from '../selector';
import { EjemploDeBorrar, EjemploDeTrabajando } from './ejemplos-que-andan';

export function Piezas({ opciones }: { opciones: Opciones }) {
  return (
    <MarcoSinBarra consultora={consultoraDe(varianteDe(opciones))} iconos={ICONOS}>
      <div className={estilos.pila}>
        <h1>Piezas sueltas</h1>
        <ControlesDeUnaParte />

        <section className={estilos.tarjeta}>
          <h2>Botones</h2>
          <div className={estilos.fila}>
            <Boton tipo="principal">Subir documento</Boton>
            <Boton>Descargar lista</Boton>
            <Boton tipo="borrar">Anular checklist</Boton>
          </div>
          <div className={estilos.fila}>
            <EjemploDeTrabajando />
          </div>
        </section>

        <section className={estilos.tarjeta}>
          <h2>Campos</h2>
          <Campo nombre="Nombre del lugar" defaultValue="Planta Norte" autoComplete="off" />
          <Campo nombre="CUIT" obligatorio error="Falta el CUIT." autoComplete="off" />
        </section>

        <section className={estilos.tarjeta}>
          <h2>Estados</h2>
          <div className={estilos.fila}>
            <Estado color="vigente">Vigente</Estado>
            <Estado color="por-vencer">Por vencer</Estado>
            <Estado color="vencido">Vencido</Estado>
            <Estado color="por-aprobar">Por aprobar</Estado>
          </div>
        </section>

        <section className={estilos.tarjeta}>
          <h2>Mensajes</h2>
          <Mensaje tipo="error">No se pudo guardar el documento.</Mensaje>
          <Mensaje tipo="advertencia">Este documento vence en 15 días.</Mensaje>
          <Mensaje tipo="bien">El documento quedó guardado.</Mensaje>
        </section>

        <section className={estilos.tarjeta}>
          <h2>Ventana de borrar</h2>
          <div className={estilos.fila}>
            <EjemploDeBorrar />
          </div>
        </section>

        <section className={estilos.tarjeta}>
          <h2>Textos y enlaces</h2>
          <h3>Un título más chico</h3>
          <p>Texto común: CUIT 30-00000000-0, con vencimiento el 14/08/2027.</p>
          <p className={estilos.secundario}>Texto secundario: Calle Falsa 123, Ciudad Ejemplo.</p>
          <p>
            <Enlace href="/muestra">Un enlace, que lleva al índice</Enlace>
          </p>
          <p className={estilos.suave}>
            Sobre el fondo suave, un texto y <Enlace href="/muestra">un enlace</Enlace>
          </p>
        </section>
      </div>
    </MarcoSinBarra>
  );
}
