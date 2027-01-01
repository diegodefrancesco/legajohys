import { DIRECCION_DE_LA_COMPUTADORA } from '../../lib/computadora';

export const SERVIDOR = process.env.SERVIDOR_DE_PRUEBAS ?? DIRECCION_DE_LA_COMPUTADORA;

export const BASE_AL_DIA = 'e2e_al_dia';
/** Publicada, y sin ningún dato. */
export const BASE_SIN_DATOS = 'e2e_sin_datos';
export const BASE_SIN_PREPARAR = 'e2e_sin_preparar';

export function direccionDe(base: string): string {
  const url = new URL(SERVIDOR);
  url.pathname = `/${base}`;
  return url.href;
}

/** Donde la prueba se queda escuchando, para saber si alguien consulta la base. */
export const PUERTO_ESPIA = 31999;

/** Una instalación por cada situación que puede mostrar la página. */
export const INSTALACIONES = {
  alDia: {
    puerto: 31001,
    entorno: { INSTALACION_DE_PRUEBA: 'si', DATABASE_URL: direccionDe(BASE_AL_DIA) },
  },
  sinDatos: {
    puerto: 31005,
    entorno: { INSTALACION_DE_PRUEBA: 'si', DATABASE_URL: direccionDe(BASE_SIN_DATOS) },
  },
  faltanCambios: {
    puerto: 31002,
    entorno: { INSTALACION_DE_PRUEBA: 'si', DATABASE_URL: direccionDe(BASE_SIN_PREPARAR) },
  },
  baseCaida: {
    puerto: 31003,
    entorno: {
      INSTALACION_DE_PRUEBA: 'si',
      DATABASE_URL: 'postgresql://ana:clave-secreta@127.0.0.1:1/base-secreta',
    },
  },
  sinMarca: {
    puerto: 31004,
    entorno: {
      INSTALACION_DE_PRUEBA: '',
      DATABASE_URL: `postgresql://ana:clave-secreta@127.0.0.1:${PUERTO_ESPIA}/base-secreta`,
    },
  },
};
