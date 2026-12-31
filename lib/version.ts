import { version } from '@/package.json';

/**
 * La versión instalada. La usan solo los marcos con usuario, que se arman en el servidor: a quien
 * no ingresó no se le dice, porque sabría si la instalación está desactualizada.
 */
export const VERSION = version;
