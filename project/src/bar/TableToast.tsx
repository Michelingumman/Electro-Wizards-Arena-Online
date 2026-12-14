import { Check, Undo2 } from 'lucide-react';
import { Pixel } from '../components/ui/Pixel';
import type { usePersonalTab } from './usePersonalTab';

export function TableToast({ line, tab }: { line: string; tab: ReturnType<typeof usePersonalTab> }) {
  return (
    <section className="bar-toast" aria-label="Bordsskål">
      <Pixel name="can-cup" />
      <div>
        <h3>{line}</h3>
        <span aria-live="polite">{tab.checked ? '1 klunk på din nota' : 'Skåla vid bordet'}</span>
      </div>
      <button
        onClick={tab.toggle}
        aria-pressed={tab.checked}
        aria-label={tab.checked ? 'Ångra klunk' : 'Bekräfta · 1 klunk'}
      >
        {tab.checked ? (
          <>
            <Undo2 size={16} /> Ångra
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
