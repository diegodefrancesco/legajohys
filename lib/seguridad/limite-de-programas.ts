/** Un permiso al azar, que vale para una sola visita. */
export function permisoNuevo(): string {
  return btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16))));
}

/**
 * Qué puede cargar una página: los archivos de la propia aplicación y los programas sueltos que
 * lleven el permiso de esa visita. Cualquier otro lo frena el navegador.
 *
 * No lleva reglas para un hosting en particular.
 */
export function limiteDeProgramas({
  permiso,
  alProgramar = false,
}: {
  permiso: string;
  alProgramar?: boolean;
}): string {
  return [
    "default-src 'self'",
    // Next.js necesita «unsafe-eval» solo mientras se programa.
    `script-src 'self' 'nonce-${permiso}'${alProgramar ? " 'unsafe-eval'" : ''}`,
    `style-src 'self' 'nonce-${permiso}'`,
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');
}
