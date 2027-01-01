'use client';

import {
  Bell,
  CalendarDays,
  Cog,
  History,
  Moon,
  Smartphone,
  SquareArrowRightExit,
  Sun,
  UserRound,
  UsersRound,
} from 'lucide-react';
import { useState } from 'react';
import { EntradaDeMenu, LineaDeMenu, Menu } from '@/componentes/piezas/menu';
import { iniciales } from '@/lib/iniciales';
import { Contador } from './contador';
import { useEsCelular } from './es-celular';
import { instalar, PasosParaInstalar, useSePuedeInstalar } from './instalar';
import estilos from './menu-del-usuario.module.css';
import { useModo } from './modo';
import { useSalir } from './salir';
import type { DestinoConContador, Usuario } from './tipos';

type Props = { usuario: Usuario; agenda?: DestinoConContador; avisos?: DestinoConContador };

/**
 * Las iniciales de quien entró, y su menú. En el celular lleva también la agenda general y los
 * avisos, que en la computadora son íconos del encabezado.
 */
export function MenuDelUsuario({ usuario, agenda, avisos }: Props) {
  const celular = useEsCelular();
  const hayPendientes = Boolean(agenda?.contador || avisos?.contador);
  const { nombre, correo, perfil, usuarios, configuracion, registro, modo, salir } = usuario;
  const [modoActual, ponerModo] = useModo();
  const alSalir = useSalir(salir?.cerrar);
  const sePuedeInstalar = useSePuedeInstalar();
  const [pasos, mostrarPasos] = useState(false);
  const otroModo = modoActual === 'claro' ? 'oscuro' : 'claro';
  const hayEntradas = perfil || usuarios || configuracion || registro;
  const letras = iniciales(nombre);
  return (
    <>
      <Menu
        desde="derecha"
        boton={
          <button
            className={estilos.boton}
            aria-label={`Tu usuario, ${letras}${celular && hayPendientes ? ', hay pendientes' : ''}`}
            title={nombre}
          >
            {letras}
            {hayPendientes && <span className={estilos.punto} />}
          </button>
        }
      >
        <div className={estilos.quien}>
          <span className={estilos.nombre}>{nombre}</span>
          <small>{correo}</small>
        </div>
        {celular && (agenda || avisos) && (
          <>
            <LineaDeMenu />
            <EntradaDeMenu
              nombre="Agenda general"
              Icono={CalendarDays}
              destino={agenda}
              alFinal={<Contador cuantos={agenda?.contador} />}
            />
            <EntradaDeMenu
              nombre="Avisos"
              Icono={Bell}
              destino={avisos}
              alFinal={<Contador cuantos={avisos?.contador} />}
            />
          </>
        )}
        {hayEntradas && <LineaDeMenu />}
        <EntradaDeMenu nombre="Mi perfil" Icono={UserRound} destino={perfil} />
        <EntradaDeMenu nombre="Usuarios y grupos" Icono={UsersRound} destino={usuarios} />
        <EntradaDeMenu nombre="Configuración" Icono={Cog} destino={configuracion} />
        <EntradaDeMenu nombre="Registro de actividad" Icono={History} destino={registro} />
        {(modo || sePuedeInstalar) && <LineaDeMenu />}
        <EntradaDeMenu
          nombre={otroModo === 'oscuro' ? 'Modo oscuro' : 'Modo claro'}
          Icono={otroModo === 'oscuro' ? Moon : Sun}
          destino={
            modo && {
              alTocar: () => {
                ponerModo(otroModo);
                void modo.guardar?.(otroModo);
              },
            }
          }
        />
        <EntradaDeMenu
          nombre="Instalar en el celular"
          Icono={Smartphone}
          destino={
            sePuedeInstalar
              ? { alTocar: () => void instalar().then((sePidio) => mostrarPasos(!sePidio)) }
              : undefined
          }
        />
        {salir && <LineaDeMenu />}
        <EntradaDeMenu
          nombre="Cerrar sesión"
          Icono={SquareArrowRightExit}
          destino={salir && { alTocar: alSalir }}
        />
      </Menu>
      {pasos && <PasosParaInstalar alCerrar={() => mostrarPasos(false)} />}
    </>
  );
}
