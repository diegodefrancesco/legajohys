import type { Consultora, IconosDelEncabezado, Lugar } from '@/componentes/marco/tipos';
import logoAlto from './logos/alto.svg';
import logoAncho from './logos/ancho.svg';
import logoComun from './logos/comun.svg';

// Todo es ficticio, y nada va a la base.

/** Lo que se le puede pedir a una parte en su dirección, como `?con=logo-ancho`. */
export type Opciones = Readonly<Record<string, string | string[] | undefined>>;

const CONSULTORA: Consultora = {
  nombre: 'Consultora Ejemplo',
  contacto: ['11 0000-0000', 'contacto@ejemplo.com'],
};

const LARGO =
  'Consultora Ejemplo de Higiene, Seguridad y Medio Ambiente del Litoral y Asociados SRL';

const VARIANTES = {
  'sin-logo': { nombre: 'Sin logo', consultora: CONSULTORA },
  logo: { nombre: 'Con logo', consultora: { ...CONSULTORA, logo: logoComun.src } },
  'logo-ancho': { nombre: 'Logo muy ancho', consultora: { ...CONSULTORA, logo: logoAncho.src } },
  'logo-alto': { nombre: 'Logo muy alto', consultora: { ...CONSULTORA, logo: logoAlto.src } },
  'nombres-largos': { nombre: 'Nombres largos', consultora: { ...CONSULTORA, nombre: LARGO } },
} satisfies Record<string, { nombre: string; consultora: Consultora }>;

type Variante = keyof typeof VARIANTES;

export const LISTA_DE_VARIANTES = Object.entries(VARIANTES).map(([cual, { nombre }]) => ({
  cual: cual as Variante,
  nombre,
}));

export function varianteDe({ con }: Opciones): Variante {
  return typeof con === 'string' && Object.hasOwn(VARIANTES, con) ? (con as Variante) : 'sin-logo';
}

export function consultoraDe(variante: Variante): Consultora {
  return VARIANTES[variante].consultora;
}

export function lugarDe(variante: Variante): Lugar {
  const largo = variante === 'nombres-largos';
  return {
    empresa: largo
      ? 'Empresa Ejemplo de Construcciones Metalúrgicas y Montajes Industriales del Sur SA'
      : 'Empresa Ejemplo SA',
    nombre: largo
      ? 'Planta Norte, nave principal, depósito de materias primas y oficinas'
      : 'Planta Norte',
    datosDeLaEmpresa: [
      { nombre: 'CUIT', valor: '30-00000000-0' },
      { nombre: 'ART', valor: 'Aseguradora Ejemplo, contrato 000000' },
      { nombre: 'Teléfono de la ART', valor: '0800 000 0000' },
    ],
    datosDelLugar: [
      { nombre: 'Domicilio', valor: 'Calle Falsa 123, Ciudad Ejemplo (0000)' },
      { nombre: 'Contacto', valor: 'Marta Ejemplo, 11 0000-0000' },
    ],
    editar: {},
    verEmpresa: {},
    cambiar: {},
  };
}

/** Todos los íconos, que acá no llevan a ninguna pantalla. */
export const ICONOS: IconosDelEncabezado = {
  buscar: {},
  agenda: { contador: 12 },
  avisos: { contador: 100 },
  usuario: {
    nombre: 'Dana Ficticia',
    correo: 'dana@ejemplo.com',
    perfil: {},
    usuarios: {},
    configuracion: {},
    registro: {},
    modo: {},
    salir: {},
  },
};
