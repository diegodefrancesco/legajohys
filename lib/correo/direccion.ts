/** Lo más largo que puede ser un correo. */
export const LETRAS_DEL_CORREO = 254;

// La misma regla que usa la herramienta de ingreso: si la nuestra dejara pasar uno más, fallaría.
const CORREO = /^(?!\.)(?!.*\.\.)[a-z0-9_'+\-.]*[a-z0-9_+-]@([a-z0-9][a-z0-9-]*\.)+[a-z]{2,}$/;

/** Un correo como se guarda: en minúsculas y sin los espacios de las puntas. */
export function emprolijarCorreo(escrito: string): string {
  return escrito.trim().toLowerCase();
}

/** Dice si un correo ya emprolijado está bien escrito. No dice si existe. */
export function esCorreo(correo: string): boolean {
  return correo.length <= LETRAS_DEL_CORREO && CORREO.test(correo);
}
