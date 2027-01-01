'use client';

import { unstable_rethrow } from 'next/navigation';
import { useOffline } from 'next/offline';
import {
  type ReactNode,
  type SubmitEvent,
  useEffect,
  useRef,
  useState,
  useTransition,
} from 'react';
import type { Respuesta } from '@/lib/formulario';
import { nuevoId } from '@/lib/id';
import { Campos, Pila } from './acomodar';
import { Boton } from './boton';
import { Mensaje } from './mensaje';

const MINUTO = 60_000;

type Props<Campo extends string, Bien> = {
  /** Lo que hace el servidor. Cada envío lleva un «pedido»: si llega dos veces, se hace una. */
  enviar: (datos: FormData) => Promise<Respuesta<Campo> | Bien>;
  /** Lo que dice el botón. */
  boton: string;
  /** Los campos, siempre uno debajo del otro. */
  deAUno?: boolean;
  /** Si no va a otra pantalla, qué hacer con lo que contestó. */
  alTerminar?: (respuesta: Bien) => void;
  /** Los campos, con lo que haya que corregir en cada uno. */
  children: (errores: Partial<Record<Campo, string>>) => ReactNode;
};

/**
 * Un formulario que se manda al servidor. Lo escrito queda siempre, también después de un error.
 * Sin conexión no se manda.
 */
export function Formulario<Campo extends string, Bien extends { estado: 'bien' }>({
  enviar,
  boton,
  deAUno = false,
  alTerminar,
  children,
}: Props<Campo, Bien>) {
  const sinConexion = useOffline();
  const [enviando, empezar] = useTransition();
  const [respuesta, setRespuesta] = useState<Respuesta<Campo>>();
  const formulario = useRef<HTMLFormElement>(null);
  // Aparte de «enviando», que se entera tarde: dos toques muy seguidos lo mandarían dos veces.
  const enCamino = useRef(false);

  // A lo primero que haya que corregir.
  useEffect(() => {
    if (respuesta?.estado !== 'revisar') return;
    formulario.current?.querySelector<HTMLElement>('[aria-invalid=true]')?.focus();
  }, [respuesta]);

  function alEnviar(evento: SubmitEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (enCamino.current || enviando || sinConexion) return;
    enCamino.current = true;
    const datos = new FormData(evento.currentTarget);
    datos.set('pedido', nuevoId());
    empezar(async () => {
      try {
        const nueva = await enviar(datos);
        if (nueva.estado === 'bien') {
          setRespuesta(undefined);
          alTerminar?.(nueva as Bien);
        } else {
          setRespuesta(nueva);
        }
      } catch (error) {
        // Ir a otra pantalla también llega por acá.
        unstable_rethrow(error);
        setRespuesta({
          estado: 'mal',
          mensaje: 'No se pudo enviar. Probá de nuevo en un momento.',
        });
      } finally {
        enCamino.current = false;
      }
    });
  }

  return (
    // Con «post», si se envía antes de que la pantalla termine de cargar, nada va en la dirección.
    <form ref={formulario} method="post" onSubmit={alEnviar} noValidate>
      <Pila>
        <Campos hasta={deAUno ? 1 : 2}>
          {children(respuesta?.estado === 'revisar' ? respuesta.errores : {})}
        </Campos>
        {respuesta?.estado === 'mal' && <Mensaje tipo="error">{respuesta.mensaje}</Mensaje>}
        {respuesta?.estado === 'espera' && <Espera respuesta={respuesta} />}
        <div>
          <Boton type="submit" tipo="principal" trabajando={enviando}>
            {boton}
          </Boton>
        </div>
      </Pila>
    </form>
  );
}

/** Cuánto falta para volver a probar. Cambia una vez por minuto, y cuando termina lo dice. */
function Espera({ respuesta }: { respuesta: { falta: number } }) {
  const [falta, setFalta] = useState(respuesta.falta);
  useEffect(() => {
    const termina = Date.now() + respuesta.falta;
    const mirar = () => setFalta(termina - Date.now());
    mirar();
    const reloj = setInterval(mirar, 1_000);
    return () => clearInterval(reloj);
  }, [respuesta]);

  if (falta <= 0) return <Mensaje tipo="bien">Ya podés probar de nuevo.</Mensaje>;
  const minutos = Math.ceil(falta / MINUTO);
  return (
    <Mensaje tipo="error">
      Hubo demasiados intentos. Vas a poder probar de nuevo en{' '}
      {minutos === 1 ? 'menos de un minuto' : `${minutos} minutos`}.
    </Mensaje>
  );
}
