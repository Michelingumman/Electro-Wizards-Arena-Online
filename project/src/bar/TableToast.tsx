import { Check, Undo2 } from 'lucide-react';
import { Pixel } from '../components/ui/Pixel';
import type { usePersonalTab } from './usePersonalTab';

type Props = { title: string; line: string; tab: ReturnType<typeof usePersonalTab> };

export function TableToast({ title, line, tab }: Props) {
  return (
    <section className="bar-toast" aria-label="Bordsskål">
      <Pixel name="can-cup" />
      <div>
        <h3>{title}</h3>
        <p>{line}</p>
      </div>
      <button
        onClick={tab.toggle}
        aria-pressed={tab.checked}
        aria-label={tab.checked ? 'Ångra klunk' : 'Bekräfta · 1 klunk'}
      >
        {tab.checked ? (
          <>
            <Undo2 size={16} /> 1 klunk på notan · Ångra
          </>
        ) : (
          <>
            <Check size={17} /> Bekräfta · 1 klunk
          </>
        )}
      </button>
    </section>
  );
}
