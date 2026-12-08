import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

type Phase = 'knowledge' | 'action' | 'end' | 'gameOver' | 'setup';

interface GameAnnouncerProps {
  turn: number;
  phase: Phase;
  isMyTurn: boolean;
  playerName?: string;
  opponentName?: string;
  showDuring?: number; // ms
}

const DEFAULT_DURATION = 1800;

const GameAnnouncer: React.FC<GameAnnouncerProps> = ({
  turn,
  phase,
  isMyTurn,
  playerName,
  opponentName,
  showDuring = DEFAULT_DURATION,
}) => {
  const [visible, setVisible] = useState(false);
  const [message, setMessage] = useState('');
  const { t } = useTranslation();
  const lastKeyRef = useRef<string>('');

  const key = useMemo(() => `${turn}:${phase}:${isMyTurn ? 'me' : 'opp'}`, [turn, phase, isMyTurn]);

  useEffect(() => {
    if (phase !== 'knowledge' && phase !== 'action') return;
    if (key === lastKeyRef.current) return;

    lastKeyRef.current = key;

    const who = isMyTurn ? (playerName || t('game.you')) : (opponentName || t('table.opponent'));
    const phaseText = phase === 'knowledge' ? t('table.knowledgePhase') : t('table.actionPhase');
    const ownerText = isMyTurn && who === t('game.you') ? t('table.yourTurn') : t('table.actorTurn', { label: who });
    const msg = t('table.announce', { owner: ownerText, phase: phaseText });

    setMessage(msg);
    setVisible(true);

    const timer = setTimeout(() => setVisible(false), showDuring);
    return () => clearTimeout(timer);
  }, [key, phase, isMyTurn, playerName, opponentName, showDuring, t]);

  if (!visible) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-[60] flex items-start justify-center">
      <div
        className="surface-obsidian mt-16 rounded-xl border px-6 py-4 text-white shadow-2xl backdrop-blur-sm
                      transform transition-all duration-700 ease-out animate-[fadeIn_200ms_ease-out]
                     "
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        <div className="text-center text-sm text-amber-100/75">{t('game.turn', { turn })}</div>
        <div className="font-display text-center text-2xl font-semibold">
          {message}
        </div>
      </div>
    </div>
  );
};

export default GameAnnouncer;
