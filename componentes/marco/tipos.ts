import type { Dato } from '@/componentes/piezas/datos';
import type { Modo } from '@/lib/aspecto/paletas';

/** La consultora que instaló LegajoHYS. */
export type Consultora = {
  nombre: string;
  /** La dirección de su logo. Sin logo, va su nombre. */
  logo?: string;
  /** El teléfono, el correo o lo que haya cargado. */
  contacto?: string[];
};

/**
 * Qué pasa al tocar algo del marco: va a una dirección o hace algo en la pantalla. Lo que no
 * recibe el suyo todavía no anda, y por eso no se dibuja.
 */
export type Destino = { href?: string; alTocar?: () => void };

export type DestinoConContador = Destino & { contador?: number };

/** El lugar en el que se está, solo adentro de un establecimiento o una obra. */
export type Lugar = {
  empresa: string;
  nombre: string;
  /** Lo que muestra la ventana que se abre al tocarlo. */
  datosDeLaEmpresa?: readonly Dato[];
  datosDelLugar?: readonly Dato[];
  /** Los botones de esa ventana. */
  editar?: Destino;
  verEmpresa?: Destino;
  cambiar?: Destino;
};

/** Quien entró, y a dónde va cada entrada de su menú. */
export type Usuario = {
  nombre: string;
  correo: string;
  perfil?: Destino;
  usuarios?: Destino;
  configuracion?: Destino;
  registro?: Destino;
  /** Para pasar de claro a oscuro. El cambio se ve en el momento, y `guardar` lo deja elegido. */
  modo?: { guardar?: (modo: Modo) => Promise<void> };
  /** Cierra la sesión. Después se ve el ingreso. */
  salir?: { cerrar?: () => Promise<void> };
};

export type IconosDelEncabezado = {
  buscar?: Destino;
  agenda?: DestinoConContador;
  avisos?: DestinoConContador;
  usuario?: Usuario;
};

export type Seccion =
  'documentos' | 'agenda' | 'visitas' | 'plan-de-accion' | 'capacitacion' | 'checklists';

export type SeccionesDeLaBarra = {
  /** La vuelta a las empresas. */
  volver?: Destino;
  secciones?: Partial<Record<Seccion, DestinoConContador>>;
  /** En cuál se está. */
  elegida?: Seccion;
};
