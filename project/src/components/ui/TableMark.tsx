import { GameMode } from '../../types/game';
import { Pixel } from './Pixel';
import { gameTile } from '../../utils/cardTile';

export function TableMark({ mode = 'classic' }: { mode?: GameMode }) {
  return <Pixel name={gameTile(mode)} className="table-mark"/>;
}
