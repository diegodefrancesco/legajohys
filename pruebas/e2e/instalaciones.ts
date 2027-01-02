import { DIRECCION_DE_LA_COMPUTADORA } from '../../lib/computadora';

export const SERVIDOR = process.env.SERVIDOR_DE_PRUEBAS ?? DIRECCION_DE_LA_COMPUTADORA;

export const BASE_AL_DIA = 'e2e_al_dia';
/** Con los usuarios y nada más. */
export const BASE_SIN_ACTIVIDAD = 'e2e_sin_actividad';
/** Recién publicada, sin ningún usuario. */
export const BASE_NUEVA = 'e2e_nueva';
/** Igual, pero nadie la estrena: siempre se puede mirar el primer acceso. */
export const BASE_SIN_ESTRENAR = 'e2e_sin_estrenar';
/** Donde las pruebas ingresan de verdad, fallan y cambian contraseñas. */
export const BASE_DEL_INGRESO = 'e2e_ingreso';
export const BASE_SIN_PREPARAR = 'e2e_sin_preparar';

export function direccionDe(base: string): string {
  const url = new URL(SERVIDOR);
  url.pathname = `/${base}`;
  return url.href;
}

// Ninguna es un secreto: abren solo lo que prenden estas pruebas, con datos ficticios.
export const CONTRASENA = 'faro tortuga mandarina';
export const CLAVE_DIARIA = 'clave-de-las-pruebas-para-la-tarea-diaria';
export const CLAVE_DE_EMERGENCIA = 'emergencia-de-las-pruebas';
export const SECRETO = 'solo-para-las-pruebas-del-navegador-de-legajohys';
/** El enlace que Carla recibió por correo y nunca usa, para mirar la pantalla que abre. */
export const ENLACE_SIN_USAR = 'enlace-de-carla-que-las-pruebas-nunca-usan-';
/** El encabezado en el que la instalación del ingreso recibe la IP. Cada prueba pone la suya. */
export const ENCABEZADO_IP = 'x-ip-de-prueba';

function instalacion(puerto: number, base: string, otras: Record<string, string> = {}) {
  return {
    puerto,
    entorno: {
      INSTALACION_DE_PRUEBA: 'si',
      DATABASE_URL: base,
      BETTER_AUTH_SECRET: SECRETO,
      BETTER_AUTH_URL: `http://localhost:${puerto}`,
      CRON_SECRET: CLAVE_DIARIA,
      CLAVE_DE_LOS_FICTICIOS: CONTRASENA,
      CLAVE_DE_EMERGENCIA: '',
      ENCABEZADO_IP: '',
      ...otras,
    },
  };
}

/** Una instalación por cada situación que puede mostrar la aplicación. */
export const INSTALACIONES = {
  alDia: instalacion(31001, direccionDe(BASE_AL_DIA)),
  faltanCambios: instalacion(31002, direccionDe(BASE_SIN_PREPARAR)),
  baseCaida: instalacion(31003, 'postgresql://ana:clave-secreta@127.0.0.1:1/base-secreta'),
  sinMarca: instalacion(31004, direccionDe(BASE_AL_DIA), { INSTALACION_DE_PRUEBA: '' }),
  sinActividad: instalacion(31005, direccionDe(BASE_SIN_ACTIVIDAD), {
    CLAVE_DE_EMERGENCIA: 'corta-y-secreta',
  }),
  nueva: instalacion(31006, direccionDe(BASE_NUEVA)),
  ingreso: instalacion(31007, direccionDe(BASE_DEL_INGRESO), {
    CLAVE_DE_EMERGENCIA,
    ENCABEZADO_IP,
  }),
  malConfigurada: instalacion(31008, direccionDe(BASE_AL_DIA), {
    BETTER_AUTH_SECRET: 'corta-y-secreta',
    CRON_SECRET: '',
  }),
  sinEstrenar: instalacion(31009, direccionDe(BASE_SIN_ESTRENAR)),
};
