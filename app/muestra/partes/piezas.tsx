import { Ban, Download, Upload } from 'lucide-react';
import { MarcoSinBarra } from '@/componentes/marco/sin-barra';
import { Fila, Pila, Tarjeta } from '@/componentes/piezas/acomodar';
import { Boton } from '@/componentes/piezas/boton';
import { Campo, Desplegable } from '@/componentes/piezas/campo';
import { Enlace } from '@/componentes/piezas/enlace';
import { Estado } from '@/componentes/piezas/estado';
import { Filtros } from '@/componentes/piezas/filtros';
import { Mensaje } from '@/componentes/piezas/mensaje';
import { Momento } from '@/componentes/piezas/momento';
import { Casilla } from '@/componentes/piezas/opciones';
import { Pestanas } from '@/componentes/piezas/pestanas';
import { Tabla } from '@/componentes/piezas/tabla';
import { consultoraDe, ICONOS, type Opciones, varianteDe } from '../ejemplos';
import { ControlesDeUnaParte } from '../selector';
import {
  EjemploDeBorrar,
  EjemploDeMenu,
  EjemploDeTrabajando,
  EjemploDeVentana,
} from './ejemplos-que-andan';
import { Medidas } from './medidas';

const MOMENTO = new Date('2027-08-15T02:30:00Z');

function textoDe(opcion: string | string[] | undefined): string | undefined {
  return typeof opcion === 'string' ? opcion : undefined;
}

export function Piezas({ opciones }: { opciones: Opciones }) {
  return (
    <MarcoSinBarra consultora={consultoraDe(varianteDe(opciones))} iconos={ICONOS}>
      <Pila>
        <h1>Piezas sueltas</h1>
        <ControlesDeUnaParte />

        <Tarjeta>
          <h2>Botones</h2>
          <Fila>
            <Boton tipo="principal">Subir documento</Boton>
            <Boton>Descargar lista</Boton>
            <Boton tipo="borrar">Anular checklist</Boton>
          </Fila>
          <h3>Con un ícono</h3>
          <Fila>
            <Boton tipo="principal">
              <Upload />
              Subir archivo
            </Boton>
            <Boton>
              <Download />
              Descargar Excel
            </Boton>
            <Boton tipo="borrar">
              <Ban />
              Anular visita
            </Boton>
          </Fila>
          <Fila>
            <EjemploDeTrabajando />
          </Fila>
        </Tarjeta>

        <Tarjeta>
          <h2>Campos</h2>
          <Campo nombre="Nombre del lugar" defaultValue="Planta Norte" autoComplete="off" />
          <Campo nombre="CUIT" obligatorio error="Falta el CUIT." autoComplete="off" />
          <Campo nombre="Fecha" type="date" defaultValue="2027-08-14" />
          <Desplegable nombre="Tipo de documento" defaultValue="ruido">
            <optgroup label="Mediciones">
              <option value="ruido">Medición de ruido</option>
              <option value="iluminacion">Medición de iluminación</option>
            </optgroup>
            <optgroup label="Capacitación">
              <option value="planilla">Planilla de asistencia</option>
            </optgroup>
          </Desplegable>
          <Desplegable nombre="Sector" obligatorio error="Falta elegir el sector.">
            <option value="">Elegir…</option>
            <option value="deposito">Depósito</option>
          </Desplegable>
          <Fila>
            <Casilla defaultChecked>Tiene vencimiento</Casilla>
            <Casilla>Mostrar los archivados</Casilla>
          </Fila>
        </Tarjeta>

        <Tarjeta>
          <h2>Filtros</h2>
          <p>Quedan en la dirección de la página. Acá no hay ninguna lista para filtrar.</p>
          <Filtros
            nombre="Filtros de ejemplo"
            direccion="/muestra/piezas"
            campos={[
              { tipo: 'fecha', nombre: 'Desde', en: 'desde', valor: textoDe(opciones.desde) },
              {
                tipo: 'lista',
                nombre: 'Tipo',
                en: 'tipo',
                valor: textoDe(opciones.tipo),
                todos: 'Todos',
                opciones: [
                  { valor: 'ruido', texto: 'Medición de ruido' },
                  { valor: 'planilla', texto: 'Planilla de asistencia' },
                ],
              },
            ]}
          />
        </Tarjeta>

        <Tarjeta>
          <h2>Estados</h2>
          <Fila>
            <Estado color="vigente">Vigente</Estado>
            <Estado color="por-vencer">Por vencer</Estado>
            <Estado color="vencido">Vencido</Estado>
            <Estado color="por-aprobar">Por aprobar</Estado>
          </Fila>
        </Tarjeta>

        <Tarjeta>
          <h2>Mensajes</h2>
          <Mensaje tipo="error">No se pudo guardar el documento.</Mensaje>
          <Mensaje tipo="advertencia">Este documento vence en 15 días.</Mensaje>
          <Mensaje tipo="bien">El documento quedó guardado.</Mensaje>
        </Tarjeta>

        <Tarjeta>
          <h2>Ventanas y menús</h2>
          <Fila>
            <EjemploDeVentana />
            <EjemploDeBorrar />
            <EjemploDeMenu />
          </Fila>
        </Tarjeta>

        <Tarjeta>
          <h2>Pestañas y tablas</h2>
          <Pestanas
            nombre="Lugares de ejemplo"
            pestanas={[
              {
                titulo: 'Fijos',
                contenido: (
                  <Tabla nombre="Lugares fijos" columnas={['Lugar', 'Dirección']}>
                    <tr>
                      <td>Planta Norte</td>
                      <td>Calle Falsa 123, Ciudad Ejemplo</td>
                    </tr>
                    <tr>
                      <td>Depósito Sur</td>
                      <td>Avenida Ejemplo 456, Ciudad Ejemplo</td>
                    </tr>
                  </Tabla>
                ),
              },
              { titulo: 'Puntuales', contenido: <p>Todavía no hay lugares puntuales.</p> },
            ]}
          />
        </Tarjeta>

        <Tarjeta>
          <h2>Textos y enlaces</h2>
          <h3>Un título más chico</h3>
          <p>Texto común: CUIT 30-00000000-0, con vencimiento el 14/08/2027.</p>
          <p>
            Un momento, en la hora de la instalación: <Momento de={MOMENTO} />
          </p>
          <p>
            <small>Texto secundario: Calle Falsa 123, Ciudad Ejemplo.</small>
          </p>
          <p>
            <Enlace href="/muestra">Un enlace, que lleva al índice</Enlace>
          </p>
        </Tarjeta>

        <Tarjeta>
          <h2>Medidas</h2>
          <p>Todo lo que se ve en LegajoHYS usa estas, y ninguna otra.</p>
          <Medidas />
        </Tarjeta>
      </Pila>
    </MarcoSinBarra>
  );
}
