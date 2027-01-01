/** Lo que contesta el servidor cuando se envía un formulario. Si salió bien, suele ir a otra pantalla. */
export type Respuesta<Campo extends string = string> =
  /** Qué hay que corregir, al lado de cada campo. */
  | { estado: 'revisar'; errores: Partial<Record<Campo, string>> }
  /** Algo que no es de un campo. Va arriba del botón. */
  | { estado: 'mal'; mensaje: string }
  /** Hay que esperar, y cuántos milisegundos. */
  | { estado: 'espera'; falta: number }
  | { estado: 'bien' };
