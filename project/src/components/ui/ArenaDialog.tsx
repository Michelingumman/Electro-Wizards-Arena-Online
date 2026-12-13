import * as Dialog from '@radix-ui/react-dialog';
import { useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { useGameStore } from '../../store/gameStore';
import { getMode } from '../../config/modes';

interface Props {
  title: string;
  eyebrow?: string;
  onDismiss?: () => void;
  children: ReactNode;
}

export function ArenaDialog({ title, eyebrow, onDismiss, children }: Props) {
  const mode = useGameStore(state => getMode(state.party?.gameMode).id);
  const previous = useRef<HTMLElement | null>(null);
  return (
    <Dialog.Root open onOpenChange={open => { if (!open) onDismiss?.(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-scrim" data-mode={mode}>
          <Dialog.Content className="arena-dialog" aria-describedby={undefined}
            onOpenAutoFocus={() => {
              if (document.activeElement instanceof HTMLElement) previous.current = document.activeElement;
            }}
            onCloseAutoFocus={event => {
              if (previous.current?.isConnected) {
                event.preventDefault();
                previous.current.focus({ preventScroll: true });
              }
            }}>
            <header className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
                <Dialog.Title className="display-text break-words text-3xl">{title}</Dialog.Title>
              </div>
              {onDismiss && <Dialog.Close className="arena-icon -mr-2 -mt-2" aria-label="Stäng"><X size={20}/></Dialog.Close>}
            </header>
            {children}
          </Dialog.Content>
        </Dialog.Overlay>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
