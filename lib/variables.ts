import type { Entorno } from './instalacion-de-prueba';

/** Una variable del hosting que falta o está mal, y qué hay que hacer. Nunca lleva su valor. */
export type Falta = { variable: string; problema: string };

const LETRAS_DE_UNA_CLAVE = 32;
const LETRAS_DE_LA_EMERGENCIA = 20;

/** Lo que dice una variable, sin los espacios que se pegan al copiarla. Vacía es que no está. */
export function leerVariable(nombre: string, entorno: Entorno = process.env): string {
  return entorno[nombre]?.trim() ?? '';
}

/** Las que hacen falta para ingresar y están mal. Sin ninguna, se puede ingresar. */
export function variablesQueFaltan(entorno: Entorno = process.env): Falta[] {
  return [
    claveLarga('BETTER_AUTH_SECRET', entorno),
    direccionSegura('BETTER_AUTH_URL', entorno),
    claveLarga('CRON_SECRET', entorno),
  ].filter((falta) => falta !== undefined);
}

function claveLarga(variable: string, entorno: Entorno): Falta | undefined {
  const { length } = leerVariable(variable, entorno);
  if (length >= LETRAS_DE_UNA_CLAVE) return undefined;
  return {
    variable,
    problema:
      length === 0
        ? `Falta. Creá una clave de ${LETRAS_DE_UNA_CLAVE} caracteres o más.`
        : `Es muy corta. Tiene que tener ${LETRAS_DE_UNA_CLAVE} caracteres o más.`,
  };
}

function direccionSegura(variable: string, entorno: Entorno): Falta | undefined {
  const valor = leerVariable(variable, entorno);
  const pista = 'Va la dirección de tu sitio, que empieza con https://.';
  if (!valor) return { variable, problema: `Falta. ${pista}` };
  const url = URL.canParse(valor) ? new URL(valor) : undefined;
  const enLaComputadora = url?.protocol === 'http:' && url.hostname === 'localhost';
  if (url?.protocol === 'https:' || enLaComputadora) return undefined;
  return { variable, problema: `Está mal escrita. ${pista}` };
}

/** La dirección de esta instalación, sin nada después del dominio. */
export function direccionDelSitio(entorno: Entorno = process.env): string {
  return new URL(leerVariable('BETTER_AUTH_URL', entorno)).origin;
}

/** La clave de emergencia: no está puesta, es muy corta para servir, o se puede usar. */
export function claveDeEmergencia(
  entorno: Entorno = process.env,
): 'no-esta' | 'corta' | { clave: string } {
  const clave = leerVariable('CLAVE_DE_EMERGENCIA', entorno);
  if (!clave) return 'no-esta';
  return clave.length < LETRAS_DE_LA_EMERGENCIA ? 'corta' : { clave };
}
