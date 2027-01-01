import type { Correo } from './mandar';

/** El correo con el enlace para cambiar la contraseña. Va como texto: no hay nada que se ejecute. */
export function correoDeContrasena({
  para,
  nombre,
  consultora,
  sitio,
  enlace,
}: {
  para: string;
  nombre: string;
  consultora: string;
  sitio: string;
  enlace: string;
}): Correo {
  return {
    para,
    asunto: `Cambiar tu contraseña de LegajoHYS, de ${consultora}`,
    texto: [
      `Hola, ${nombre}:`,
      `Alguien pidió cambiar tu contraseña del LegajoHYS de ${consultora} (${sitio}). Si fuiste vos, abrí este enlace y elegí otra:`,
      enlace,
      'El enlace dura 1 hora y sirve una sola vez. Si pediste más de uno, sirve solo el último.',
      'Si no fuiste vos, no hagas nada: tu contraseña sigue siendo la misma. No le pases este enlace a nadie.',
    ].join('\n\n'),
  };
}
