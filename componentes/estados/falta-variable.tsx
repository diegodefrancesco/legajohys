import { Cog } from 'lucide-react';
import { Datos } from '@/componentes/piezas/datos';
import type { Falta } from '@/lib/variables';
import estilos from './estados.module.css';

/** La instalación está a medio configurar. Dice qué variable falta, y nunca qué tiene cargado. */
export function FaltaVariable({ faltan }: { faltan: readonly Falta[] }) {
  const una = faltan.length === 1;
  return (
    <section className={estilos.estado}>
      <Cog />
      <h1>Falta configurar LegajoHYS</h1>
      <p>
        {una ? 'Hay una variable' : 'Hay variables'} del hosting para corregir. Si no instalaste
        LegajoHYS, avisale a quien lo hizo.
      </p>
      <Datos
        datos={faltan.map(({ variable, problema }) => ({ nombre: variable, valor: problema }))}
      />
      <p>
        Después de cargarla{una ? '' : 's'}, volvé a publicar. Está explicado en la guía de
        instalación, en el paso 5.
      </p>
    </section>
  );
}
