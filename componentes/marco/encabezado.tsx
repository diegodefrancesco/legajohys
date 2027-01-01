import { Bell, CalendarDays, type LucideIcon, Search } from 'lucide-react';
import { BotonDelPanel, BotonParaContraer } from './botones-de-la-barra';
import { Contador, textoDelContador } from './contador';
import estilos from './encabezado.module.css';
import { MenuDelUsuario } from './menu-del-usuario';
import type { Consultora, DestinoConContador, IconosDelEncabezado, Lugar } from './tipos';
import { TarjetaDelLugar } from './tarjeta-del-lugar';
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
      <div className={estilos.marca}>
        {conBarra && <BotonDelPanel className={`solo-icono ${estilos.abrir}`} />}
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
        {conBarra && <BotonParaContraer className={`solo-icono ${estilos.contraer}`} />}
      </div>

      <div className={estilos.resto}>
        {lugar && <TarjetaDelLugar lugar={lugar} />}
        <div className={estilos.iconos}>
          <Icono de={Search} nombre="Buscar" destino={iconos.buscar} />
          <Icono de={CalendarDays} nombre="Agenda general" destino={iconos.agenda} enElMenu />
          <Icono de={Bell} nombre="Avisos" destino={iconos.avisos} enElMenu />
          {iconos.usuario && (
            <MenuDelUsuario
              usuario={iconos.usuario}
              agenda={iconos.agenda}
              avisos={iconos.avisos}
            />
          )}
        </div>
      </div>
    </header>
  );
}

function Icono({
  de: Dibujo,
  nombre,
  destino,
  enElMenu = false,
}: {
  de: LucideIcon;
  nombre: string;
  destino?: DestinoConContador;
  /** En el celular no va acá, sino en el menú del usuario. */
  enElMenu?: boolean;
}) {
  if (!destino) return null;
  const cuantos = textoDelContador(destino.contador);
  return (
    <Tocable
      destino={destino}
      className={`solo-icono ${enElMenu ? estilos['en-el-menu'] : ''}`}
      nombre={cuantos ? `${nombre}: ${cuantos}` : nombre}
      title={nombre}
    >
      <Dibujo />
      <Contador cuantos={destino.contador} encima />
    </Tocable>
  );
}
