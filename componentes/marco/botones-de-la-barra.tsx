'use client';

import { Menu, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { useBarra } from './estado-de-la-barra';

/** En la computadora: contrae y expande la barra. */
export function BotonParaContraer({ className }: { className: string }) {
  const { estado, alternar } = useBarra();
  const expandida = estado === 'expandida';
  const nombre = expandida ? 'Contraer la barra' : 'Expandir la barra';
  const Icono = expandida ? PanelLeftClose : PanelLeftOpen;
  return (
    <button
      type="button"
      className={className}
      aria-label={nombre}
      title={nombre}
      onClick={alternar}
    >
      <Icono size={22} />
    </button>
  );
}

/** En el celular: abre la barra, que ahí es un panel. */
export function BotonDelPanel({ className }: { className: string }) {
  const { panelAbierto, abrirPanel } = useBarra();
  return (
    <button
      type="button"
      className={className}
      aria-label="Abrir la barra"
      aria-haspopup="dialog"
      aria-expanded={panelAbierto}
      onClick={() => abrirPanel(true)}
    >
      <Menu size={22} />
    </button>
  );
}
