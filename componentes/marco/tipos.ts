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
  /** Cambiar de empresa o de lugar. */
  cambiar: Destino;
  /** El engranaje, que lleva a la configuración del lugar. */
  configurar?: Destino;
};

export type IconosDelEncabezado = {
  buscar?: Destino;
  agenda?: DestinoConContador;
  avisos?: DestinoConContador;
  usuario?: Destino;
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
