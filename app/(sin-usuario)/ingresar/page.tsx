import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { FaltaVariable } from '@/componentes/estados/falta-variable';
import { Logo } from '@/componentes/marco/logo';
import { MarcoSinEncabezado } from '@/componentes/marco/sin-encabezado';
import { Pila } from '@/componentes/piezas/acomodar';
import { Enlace, EnlacesJuntos } from '@/componentes/piezas/enlace';
import { Mensaje } from '@/componentes/piezas/mensaje';
import { pedirInstalacionLista } from '@/lib/ingreso/quien-es';
import { leerSesion } from '@/lib/ingreso/sesiones';
import { direccionParaVolver } from '@/lib/ingreso/volver';
import { claveDeEmergencia, variablesQueFaltan } from '@/lib/variables';
import { FormularioDeIngreso } from './formulario';

export default async function PaginaDeIngreso({ searchParams }: PageProps<'/ingresar'>) {
  await connection();
  const faltan = variablesQueFaltan();
  if (faltan.length > 0) {
    return (
      <MarcoSinEncabezado>
        <FaltaVariable faltan={faltan} />
      </MarcoSinEncabezado>
    );
  }
  const { volver, contrasena } = await searchParams;
  const destino = direccionParaVolver(volver);
  if (await leerSesion(await headers())) redirect(destino);
  const consultora = await pedirInstalacionLista();

  return (
    <MarcoSinEncabezado consultora={consultora}>
      <Pila>
        <Logo />
        <h1>Ingresar</h1>
        {contrasena === 'cambiada' && (
          <Mensaje tipo="bien">Tu contraseña quedó cambiada. Ya podés entrar con la nueva.</Mensaje>
        )}
        <FormularioDeIngreso volver={destino} />
        <EnlacesJuntos>
          <Enlace href="/olvide-mi-contrasena">Olvidé mi contraseña</Enlace>
          {claveDeEmergencia() !== 'no-esta' && (
            <Enlace href="/clave-de-emergencia">Entrar con la clave de emergencia</Enlace>
          )}
        </EnlacesJuntos>
      </Pila>
    </MarcoSinEncabezado>
  );
}
