/**
 * Lo único que se abre sin haber ingresado, y por qué. Todo lo demás empieza por `pedirUsuario` o
 * `pedirPropietario`: una prueba recorre el código y falla si algo no lo hace y no está acá.
 */
export const SIN_USUARIO: Readonly<Record<string, string>> = {
  'app/(sin-usuario)/ingresar/page.tsx': 'Es la puerta.',
  'app/(sin-usuario)/ingresar/acciones.ts': 'Comprueba el correo y la contraseña, con límite.',
  'app/(sin-usuario)/primer-acceso/page.tsx': 'Todavía no hay ningún usuario. No muestra datos.',
  'app/(sin-usuario)/primer-acceso/acciones.ts':
    'Pide la clave de la tarea diaria, con límite, y solo si no hay usuarios.',
  'app/(sin-usuario)/olvide-mi-contrasena/page.tsx': 'Quien la olvidó no puede entrar.',
  'app/(sin-usuario)/olvide-mi-contrasena/acciones.ts':
    'Contesta siempre lo mismo, y manda hasta 3 enlaces por hora.',
  'app/(sin-usuario)/contrasena-nueva/page.tsx': 'Se abre con el enlace del correo.',
  'app/(sin-usuario)/contrasena-nueva/acciones.ts':
    'Pide ese enlace, que no se puede adivinar, vence y sirve una vez.',
  'app/(sin-usuario)/clave-de-emergencia/page.tsx':
    'Existe solo con la clave puesta en el hosting. No muestra datos.',
  'app/(sin-usuario)/clave-de-emergencia/acciones.ts': 'Pide esa clave, con límite.',
  'app/correos-de-prueba/page.tsx': 'Solo en una instalación de prueba. No muestra datos.',
  'app/correos-de-prueba/acciones.ts':
    'Solo en una instalación de prueba. Pide la clave de la tarea diaria, con límite.',
  'app/muestra/[[...parte]]/page.tsx':
    'Solo en una instalación de prueba. Son ejemplos: no toca la base.',
  'app/manifest.ts': 'El nombre y el ícono de la aplicación, para instalarla.',
};
