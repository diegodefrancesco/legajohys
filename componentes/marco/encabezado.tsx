import {
  Bell,
  CalendarDays,
  CircleUserRound,
  type LucideIcon,
  Search,
  Settings,
} from 'lucide-react';
import { BotonDelPanel, BotonParaContraer } from './botones-de-la-barra';
import { Contador, textoDelContador } from './contador';
import estilos from './encabezado.module.css';
import type { Consultora, DestinoConContador, IconosDelEncabezado, Lugar } from './tipos';
import { Tocable } from './tocable';

type Props = {
  consultora: Consultora;
  lugar?: Lugar;
  iconos?: IconosDelEncabezado;
  conBarra?: boolean;
};

export function Encabezado({ consultora, lugar, iconos = {}, conBarra = false }: Props) {
  return (
    <header className={`${estilos.encabezado} ${conBarra ? estilos['con-barra'] : ''}`}>
      {conBarra && <BotonDelPanel className={`${estilos.icono} ${estilos.abrir}`} />}
      <div className={estilos.marca}>
        <Tocable
          destino={{ href: '/' }}
          className={estilos.logo}
          nombre={`${consultora.nombre}, ir al inicio`}
          title={consultora.nombre}
        >
          {consultora.logo ? (
            // El componente de Next.js agrega estilos sueltos, que el límite de programas frena.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={consultora.logo} alt="" />
          ) : (
            <span className={estilos.nombre}>{consultora.nombre}</span>
          )}
        </Tocable>
        {conBarra && <BotonParaContraer className={`${estilos.icono} ${estilos.contraer}`} />}
      </div>

      {lugar && (
        <div className={estilos.lugar}>
          <Tocable
            destino={lugar.cambiar}
            className={estilos.cual}
            title={`${lugar.empresa}, ${lugar.nombre}`}
          >
            <span className={estilos.empresa}>{lugar.empresa}</span>
            <span className={estilos.obra}>{lugar.nombre}</span>
            <span className="solo-para-escuchar">Cambiar de empresa o de lugar</span>
          </Tocable>
          <Icono de={Settings} nombre="Configuración del lugar" destino={lugar.configurar} />
        </div>
      )}

      <div className={estilos.iconos}>
        <Icono de={Search} nombre="Buscar" destino={iconos.buscar} />
        <Icono de={CalendarDays} nombre="Agenda general" destino={iconos.agenda} />
        <Icono de={Bell} nombre="Avisos" destino={iconos.avisos} />
        <Icono de={CircleUserRound} nombre="Tu usuario" destino={iconos.usuario} />
      </div>
    </header>
  );
}

function Icono({
  de: Dibujo,
  nombre,
  destino,
}: {
  de: LucideIcon;
  nombre: string;
  destino?: DestinoConContador;
}) {
  if (!destino) return null;
  const cuantos = textoDelContador(destino.contador);
  return (
    <Tocable
      destino={destino}
      className={estilos.icono}
      nombre={cuantos ? `${nombre}: ${cuantos}` : nombre}
      title={nombre}
    >
      <Dibujo size={22} />
      <Contador cuantos={destino.contador} className={estilos.contador} />
    </Tocable>
  );
}
