import { Ban, Download, Upload } from 'lucide-react';
import { MarcoSinBarra } from '@/componentes/marco/sin-barra';
import { Campos, Fila, Pila, Tarjeta } from '@/componentes/piezas/acomodar';
import { Boton } from '@/componentes/piezas/boton';
import { Campo, Desplegable } from '@/componentes/piezas/campo';
import { CampoDeContrasena } from '@/componentes/piezas/campo-de-contrasena';
import { Enlace } from '@/componentes/piezas/enlace';
import { Estado } from '@/componentes/piezas/estado';
import { Mensaje } from '@/componentes/piezas/mensaje';
import { Momento } from '@/componentes/piezas/momento';
import { Casilla } from '@/componentes/piezas/opciones';
import { Pestanas } from '@/componentes/piezas/pestanas';
import { FilaDeTabla, Tabla } from '@/componentes/piezas/tabla';
import { consultoraDe, ICONOS, type Opciones, varianteDe } from '../ejemplos';
import { ControlesDeUnaParte } from '../selector';
import {
  EjemploDeBorrar,
  EjemploDeMenu,
  EjemploDeTrabajando,
  EjemploDeVentana,
} from './ejemplos-que-andan';
import { FiltrosDeEjemplo } from './filtros-de-ejemplo';
import { Medidas } from './medidas';

const COLUMNAS = [
  'Documento',
  'Empresa',
  'Lugar',
  'Sector',
  'Fecha',
  'Vence',
  'Responsable',
  'Detalle',
  'Estado',
];

const MOMENTO = new Date('2027-08-15T02:30:00Z');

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
          <Campos>
            <Campo nombre="Nombre del lugar" defaultValue="Planta Norte" autoComplete="off" />
            <Campo
              nombre="CUIT"
              obligatorio
              error="Falta el CUIT."
              inputMode="numeric"
              autoComplete="off"
            />
            <Campo nombre="Correo" type="email" autoComplete="off" />
            <Campo nombre="Teléfono" type="tel" autoComplete="off" />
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
            <CampoDeContrasena para="elegir" nombre="Contraseña" />
          </Campos>
          <Fila>
            <Casilla defaultChecked>Tiene vencimiento</Casilla>
            <Casilla>Mostrar los archivados</Casilla>
            <Casilla suelta>Casilla suelta</Casilla>
          </Fila>
        </Tarjeta>

        <Tarjeta>
          <h2>Filtros</h2>
          <p>Quedan en la dirección de la página. Acá no hay ninguna lista para filtrar.</p>
          <FiltrosDeEjemplo opciones={opciones} direccion="/muestra/piezas" />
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
                    <FilaDeTabla celdas={['Planta Norte', 'Calle Falsa 123, Ciudad Ejemplo']} />
                    <FilaDeTabla celdas={['Depósito Sur', 'Avenida Ejemplo 456, Ciudad Ejemplo']} />
                  </Tabla>
                ),
              },
              { titulo: 'Puntuales', contenido: <p>Todavía no hay lugares puntuales.</p> },
            ]}
          />
        </Tarjeta>

        <Tarjeta>
          <h2>Una tabla con muchas columnas</h2>
          <p>
            En la tableta y en la computadora se desliza si no entra. En el celular, cada fila es
            una tarjeta.
          </p>
          <Tabla nombre="Mediciones de ejemplo" columnas={COLUMNAS}>
            {['Ruido', 'Iluminación', 'Puesta a tierra'].map((medicion, i) => (
              <FilaDeTabla
                key={medicion}
                celdas={[
                  `Medición de ${medicion.toLowerCase()}`,
                  'Empresa Ejemplo SA',
                  'Planta Norte',
                  'Depósito de materias primas',
                  `${10 + i}/08/2026`,
                  `${10 + i}/08/2027`,
                  'Marta Ejemplo',
                  // Un dato que falta: en el celular no se dibuja.
                  i === 1 ? undefined : 'Con una observación',
                  <Estado key="estado" color="vigente">
                    Vigente
                  </Estado>,
                ]}
              />
            ))}
          </Tabla>
        </Tarjeta>

        <Tarjeta>
          <h2>Textos y enlaces</h2>
          <h3>Un título más chico</h3>
          <p>Texto común: CUIT 30-00000000-0, con vencimiento el 14/08/2027.</p>
          <p>
            Un texto largo no ocupa todo el ancho de la pantalla: sigue en otro renglón cerca de las
            75 letras, porque si el renglón es muy largo, al volver es fácil perderse y leer dos
            veces el mismo.
          </p>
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
