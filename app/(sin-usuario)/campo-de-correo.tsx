import { Campo } from '@/componentes/piezas/campo';

/** El correo con el que se entra. El gestor de contraseñas lo reconoce como el usuario. */
export function CampoDeCorreo({ error, obligatorio }: { error?: string; obligatorio?: boolean }) {
  return (
    <Campo
      nombre="Correo"
      name="correo"
      type="email"
      autoComplete="username"
      autoCapitalize="none"
      spellCheck={false}
      obligatorio={obligatorio}
      error={error}
    />
  );
}
