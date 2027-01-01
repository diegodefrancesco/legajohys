import { MarcoConBarra } from '@/componentes/marco/con-barra';
import type { Seccion } from '@/componentes/marco/tipos';
import { Pila } from '@/componentes/piezas/acomodar';
import { Campo } from '@/componentes/piezas/campo';
import { consultoraDe, ICONOS, lugarDe, type Opciones, varianteDe } from '../ejemplos';
import { ControlesDeUnaParte } from '../selector';
import { ContenidoLargo } from './contenido-largo';
import { FiltrosDeEjemplo } from './filtros-de-ejemplo';
import { Variantes } from './variantes';

const SECCIONES: Seccion[] = [
  'documentos',
  'agenda',
  'visitas',
  'plan-de-accion',
  'capacitacion',
  'checklists',
];

export function ConBarra({ opciones }: { opciones: Opciones }) {
  const variante = varianteDe(opciones);
  const elegida = SECCIONES.find((una) => una === opciones.seccion) ?? 'documentos';
  // Todas vuelven a esta misma pantalla, y solo cambia cuál queda marcada.
  const ir = (seccion: Seccion) => `/muestra/con-barra?con=${variante}&seccion=${seccion}`;
  const contadores: Partial<Record<Seccion, number>> = { agenda: 100, checklists: 3 };

  return (
    <MarcoConBarra
      consultora={consultoraDe(variante)}
      lugar={lugarDe(variante)}
      iconos={ICONOS}
      barra={{
        volver: {},
        elegida,
        secciones: Object.fromEntries(
          SECCIONES.map((una) => [una, { href: ir(una), contador: contadores[una] }]),
        ),
      }}
    >
      <Pila>
        <h1>Marco con barra</h1>
        <ControlesDeUnaParte />
        <Variantes parte="con-barra" />
        <Campo nombre="Un campo para escribir" name="ejemplo" autoComplete="off" />
        <FiltrosDeEjemplo opciones={opciones} direccion="/muestra/con-barra" />
        <ContenidoLargo
          opciones={opciones}
          direccion={`/muestra/con-barra?con=${variante}&seccion=${elegida}`}
        />
      </Pila>
    </MarcoConBarra>
  );
}
