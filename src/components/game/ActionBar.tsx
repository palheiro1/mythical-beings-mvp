import React from 'react';
import { Clock3, Hourglass, SkipForward } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ArenaButton, StatusBadge } from '../ui/index.js';

interface ActionBarProps {
  isMyTurn: boolean;
  phase: string;
  winner: string | null;
  actionsTaken: number;
  actionsPerTurn: number;
  turnTimer: number; // Changed to required number
  isSpectator: boolean;
  winnerLabel?: string | null;
  currentActorLabel?: string | null;
  onEndTurnClick: () => void; // Add callback for end turn button
}

const ActionBar: React.FC<ActionBarProps> = ({
  isMyTurn,
  phase,
  winner,
  actionsTaken,
  actionsPerTurn,
  turnTimer,
  isSpectator,
  winnerLabel,
  currentActorLabel,
  onEndTurnClick, // Destructure the new prop
}) => {

  const { t } = useTranslation();
  const validActionsTaken = typeof actionsTaken === 'number' ? actionsTaken : 0;
  const validActionsPerTurn = typeof actionsPerTurn === 'number' && actionsPerTurn > 0 ? actionsPerTurn : 2;
  const actionsLeft = Math.max(0, validActionsPerTurn - validActionsTaken);

  const getPhaseMessage = () => {
    if (winner) {
        return t('table.gameOverWinner', { winner: winnerLabel || t('table.player') });
    }
    if (isSpectator) return t('table.spectating');
    if (!isMyTurn) return currentActorLabel ? t('table.actorTurn', { label: currentActorLabel }) : t('table.opponentsTurn');

    switch (phase) {
      case 'knowledge':
        return t('table.yourTurnKnowledge');
      case 'action': {
        const actionsText = isNaN(actionsLeft) ? '...' : actionsLeft;
        const turnText = isNaN(validActionsPerTurn) ? '...' : validActionsPerTurn;
        // Display timer only during action phase and if it's my turn
        const timerText = isMyTurn ? t('table.actionsTimer', { seconds: turnTimer }) : '';
        return t('table.yourTurnAction', { actions: `${actionsText}/${turnText}`, timer: timerText });
      }
      case 'loading':
          return t('table.loading');
      case 'end':
          return t('table.gameEnded');
      default:
        return t('table.yourTurnPhase', { phase });
    }
  };

  const canEndTurn = isMyTurn && phase === 'action' && !winner;

  return (
    <div className="border-t border-white/10 bg-[#050810]/94 px-3 py-3 text-white shadow-[0_-18px_45px_-30px_rgba(0,0,0,0.95)] backdrop-blur-xl">
      <div className="surface-obsidian grid min-h-16 grid-cols-1 items-center gap-3 rounded-xl border px-4 py-3 md:grid-cols-[240px_1fr_260px]">
      <div className="flex items-center gap-2">
        <StatusBadge tone={winner ? 'red' : isMyTurn ? 'violet' : 'muted'}>
          {winner ? t('table.gameOverBadge') : isMyTurn ? t('table.yourTurn') : isSpectator ? t('table.spectating') : t('table.opponentTurn')}
        </StatusBadge>
      </div>
      <div className="text-center">
        <span className="font-display text-lg font-bold text-slate-100">
          {getPhaseMessage()}
        </span>
      </div>
      <div className="flex items-center justify-end gap-3">
        {isMyTurn && phase === 'action' && (
          <div className="hidden min-w-[136px] items-center gap-2 sm:flex">
            <Clock3 className="h-4 w-4 text-cyan-200" aria-hidden />
            <div className="h-2 flex-1 overflow-hidden rounded-md bg-white/10" aria-hidden>
              <div
                className="h-full bg-gradient-to-r from-cyan-300 to-violet-400 transition-all duration-500"
                style={{ width: `${Math.max(0, Math.min(100, (turnTimer / 30) * 100))}%` }}
              />
            </div>
            <span className="w-8 text-right font-mono text-xs text-cyan-100">{t('table.secondsShort', { seconds: turnTimer })}</span>
          </div>
        )}
        {isMyTurn && phase === 'action' && (
          <StatusBadge tone="amber">
            <Hourglass className="h-3.5 w-3.5" aria-hidden />
            {actionsLeft}/{validActionsPerTurn}
          </StatusBadge>
        )}
        {canEndTurn && (
          <ArenaButton
            type="button"
            onClick={onEndTurnClick}
            icon={<SkipForward className="h-4 w-4" aria-hidden />}
          >
            {t('history.endTurn')}
          </ArenaButton>
        )}
      </div>
      </div>
    </div>
  );
};

export default ActionBar;
