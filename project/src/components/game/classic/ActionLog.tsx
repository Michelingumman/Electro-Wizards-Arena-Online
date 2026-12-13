import { Party } from '../../../types/game';
import { AttackBanner } from '../modern/AttackBanner';

interface ActionLogProps {
  lastAction: Party['lastAction'];
  players: Party['players'];
}

export function ActionLog({ lastAction, players }: ActionLogProps) {
  return lastAction && <AttackBanner lastAction={lastAction} players={players} gameMode="classic" />;
}
