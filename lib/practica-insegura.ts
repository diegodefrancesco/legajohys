import { Agent } from 'node:https';

// Práctica: no comprueba el certificado, para ver que la revisión de seguridad lo frena.
export const conexionInsegura = new Agent({ rejectUnauthorized: false });
