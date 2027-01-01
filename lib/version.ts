import { version } from '@/package.json';

/**
 * La versión instalada, sin el último número si es cero: «1.0», y después «1.0.1». La usan solo los marcos con usuario, que se arman en el servidor: a quien
 * no ingresó no se le dice, porque sabría si la instalación está desactualizada.
 */
export const VERSION = version.replace(/\.0$/, '');
