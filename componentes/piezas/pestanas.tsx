'use client';

import { Tabs } from '@base-ui/react/tabs';
import type { ReactNode } from 'react';
import estilos from './pestanas.module.css';

type Props = {
  /** Qué separan. Lo dice el lector de pantalla. */
  nombre: string;
  /** Abre en la primera. */
  pestanas: readonly { titulo: string; contenido: ReactNode }[];
};

export function Pestanas({ nombre, pestanas }: Props) {
  return (
    <Tabs.Root className={estilos.todo} defaultValue={pestanas[0]?.titulo}>
      <Tabs.List className={estilos.lista} aria-label={nombre}>
        {pestanas.map(({ titulo }) => (
          <Tabs.Tab key={titulo} value={titulo} className={estilos.pestana}>
            {titulo}
          </Tabs.Tab>
        ))}
      </Tabs.List>
      {pestanas.map(({ titulo, contenido }) => (
        <Tabs.Panel key={titulo} value={titulo}>
          {contenido}
        </Tabs.Panel>
      ))}
    </Tabs.Root>
  );
}
