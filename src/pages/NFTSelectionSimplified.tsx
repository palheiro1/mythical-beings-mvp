import React, { useCallback, useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Bot, CheckCircle2, Clock3, Dices, ShieldCheck } from 'lucide-react';
import Card from '../components/Card.js';
import GameStateDebug from '../components/GameStateDebug.js';
import { Creature } from '../game/types.js';
import { getCardGameSessionState, getGameDetails, lockCompetitiveCards, PLAYHUB_COMPETITIVE_MODE_ID } from '../utils/supabase.js';
import { useAuth } from '../hooks/useAuth.js';
import { NFTSelectionNavigationManager } from '../utils/NavigationManager.js';
// --- Import the base creature data ---
import { creatures as creatureData } from '@mythicalb/wisdom-duel-engine/catalog';
import { ArenaButton, ErrorRecoveryPanel, Panel, SpinnerEmblem, StatusBadge } from '../components/ui/index.js';
import { cn } from '../components/ui/cn.js';
import { clearBotCreatureSelection, writeBotCreatureSelection } from '../utils/botSelection.js';
import { useTranslation } from 'react-i18next';
import {
  CHAMPIONSHIP_KEY,
  TRAINING_PREVIEW_ENABLED,
  TRAINING_PREVIEW_KEY,
} from '../config/release.js';

// --- Define ALL_CREATURES constant ---
const ALL_CREATURES: Creature[] = creatureData as Creature[];

const TRAINING_HAND_SIZE = 5;

type SelectionMode = 'pvp' | 'bot';

interface NFTSelectionSimplifiedProps {
  mode?: SelectionMode;
}

/** Known failures are stable keys translated at render (keeps `t` out of effects);
 * SDK/navigation-manager errors stay raw English strings. */
type TeamErrorReasonKey = 'team.errors.identifyFailed' | 'team.errors.loadHandFailed' | 'team.errors.confirmFailed';
type TeamError =
  | { key: TeamErrorReasonKey; params: { reason: string } }
  | { key: 'team.errors.missingId' | 'team.errors.identifying' | 'team.errors.sessionNotFound' | 'team.errors.notParticipant' | 'team.errors.managerNotReady' }
  | string;

function dealTrainingHand(): Creature[] {
  return [...ALL_CREATURES]
    .sort(() => Math.random() - 0.5)
    .slice(0, TRAINING_HAND_SIZE);
}

const NFTSelectionSimplified: React.FC<NFTSelectionSimplifiedProps> = ({ mode = 'pvp' }) => {
  const { t } = useTranslation();
  const isBotMode = mode === 'bot';
  const [selected, setSelected] = useState<string[]>([]);
  const [timer, setTimer] = useState(60);
  const [waiting, setWaiting] = useState(false);
  const [isLoadingHand, setIsLoadingHand] = useState(true);
  const [dealtCreatures, setDealtCreatures] = useState<Creature[]>([]);
  const [error, setError] = useState<TeamError | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);

  const navigate = useNavigate();
  const { gameId } = useParams<{ gameId: string }>();
  const { user, error: authError } = useAuth();
  const currentPlayerId = user?.id;
  const backTarget = isBotMode ? '/' : '/lobby';
  
  const navigationManagerRef = useRef<NFTSelectionNavigationManager | null>(null);
  const handPollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Timer logic
  useEffect(() => {
    if (isBotMode || waiting || timer <= 0) return;
    const intervalId = setInterval(() => {
      setTimer(prev => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(intervalId);
  }, [isBotMode, timer, waiting]);

  // Initialize navigation manager
  useEffect(() => {
    if (isBotMode) return;

    if (!gameId || !currentPlayerId || authError) {
      if (!gameId) setError({ key: 'team.errors.missingId' });
      if (!currentPlayerId && !authError) setError({ key: 'team.errors.identifying' });
      if (authError) setError({ key: 'team.errors.identifyFailed', params: { reason: authError } });
      setIsLoadingHand(false);
      return;
    }

    console.log('[NFTSelection] Initializing navigation manager');

    navigationManagerRef.current = new NFTSelectionNavigationManager({
      gameId,
      currentPlayerId,
      onNavigateToGame: () => {
        console.log('[NFTSelection] 🎯 Navigating to game initialization screen');
        navigate(`/game-initializing/${gameId}`);
      },
      onWaitingStateChange: (isWaiting: boolean) => {
        console.log('[NFTSelection] ⏳ Waiting state changed:', isWaiting);
        setWaiting(isWaiting);
      },
      onError: (errorMessage: string) => {
        console.error('[NFTSelection] Navigation manager error:', errorMessage);
        setError(errorMessage);
      }
    });

    return () => {
      if (navigationManagerRef.current) {
        navigationManagerRef.current.cleanup();
        navigationManagerRef.current = null;
      }
    };
  }, [gameId, currentPlayerId, authError, navigate, isBotMode]);

  const startHandPolling = useCallback((slot: number) => {
    if (handPollIntervalRef.current) return;

    console.log('[NFTSelection] Starting hand polling');
    
    handPollIntervalRef.current = setInterval(async () => {
      try {
        if (!gameId) return;
        const cardState = await getCardGameSessionState(gameId);
        const hand = cardState?.dealt_hands?.[String(slot)];
        
        if (hand && hand.length > 0) {
          const creatures = hand.map((id: string) => 
            ALL_CREATURES.find(c => c.id === id)
          ).filter(Boolean) as Creature[];
          
          setDealtCreatures(creatures);
          setIsLoadingHand(false);
          console.log('[NFTSelection] Hand loaded via polling:', creatures.length, 'cards');

          // Stop polling
          if (handPollIntervalRef.current) {
            clearInterval(handPollIntervalRef.current);
            handPollIntervalRef.current = null;
          }
        }
      } catch (error: any) {
        console.error('[NFTSelection] Hand polling error:', error);
      }
    }, 3000);
  }, [gameId]);

  // Load hand data
  useEffect(() => {
    if (isBotMode) {
      clearBotCreatureSelection();
      setSelected([]);
      setWaiting(false);
      setError(null);
      setDealtCreatures(dealTrainingHand());
      setIsLoadingHand(false);
      return;
    }

    if (!gameId || !currentPlayerId) return;

    const loadHandData = async () => {
      try {
        console.log('[NFTSelection] Loading hand data');
        setIsLoadingHand(true);
        setError(null);

        const [gameData, cardState] = await Promise.all([
          getGameDetails(gameId),
          getCardGameSessionState(gameId),
        ]);

        if (!gameData || !cardState) throw new Error('team.errors.sessionNotFound');

        const participant = gameData.participants?.find(p => p.player_id === currentPlayerId);
        if (!participant) throw new Error('team.errors.notParticipant');

        const hand = cardState.dealt_hands?.[String(participant.slot)];

        if (hand && hand.length > 0) {
          const creatures = hand.map((id: string) => 
            ALL_CREATURES.find(c => c.id === id)
          ).filter(Boolean) as Creature[];
          
          setDealtCreatures(creatures);
          setIsLoadingHand(false);
          console.log('[NFTSelection] Hand loaded:', creatures.length, 'cards');

          // Check if player already completed selection
          const playerComplete = cardState.selected_creatures?.[String(participant.slot)]?.length === 3;
          if (playerComplete) {
            console.log('[NFTSelection] Player already completed selection');
            setWaiting(true);
          }
        } else {
          console.log('[NFTSelection] No hand data, starting polling');
          startHandPolling(participant.slot);
        }

      } catch (error: any) {
        console.error('[NFTSelection] Error loading hand:', error);
        setError(error.message === 'team.errors.sessionNotFound' || error.message === 'team.errors.notParticipant'
          ? { key: error.message }
          : { key: 'team.errors.loadHandFailed', params: { reason: error.message ?? '' } });
        setIsLoadingHand(false);
      }
    };

    loadHandData();

    return () => {
      if (handPollIntervalRef.current) {
        clearInterval(handPollIntervalRef.current);
        handPollIntervalRef.current = null;
      }
    };
  }, [gameId, currentPlayerId, isBotMode, startHandPolling]);

  const toggleSelect = (id: string) => {
    if (waiting || isConfirming) return;

    setSelected(currentSelected => {
      if (currentSelected.includes(id)) {
        return currentSelected.filter(cardId => cardId !== id);
      } else if (currentSelected.length < 3) {
        return [...currentSelected, id];
      } else {
        return currentSelected;
      }
    });
  };

  const handleConfirm = async () => {
    if (selected.length !== 3 || waiting || isConfirming) {
      console.warn('[NFTSelection] Confirm conditions not met');
      return;
    }

    setIsConfirming(true);
    setError(null);

    try {
      if (isBotMode) {
        writeBotCreatureSelection(selected);
        navigate('/bot-game', { state: { selectedCreatures: selected } });
        return;
      }

      if (!gameId) {
        throw new Error('team.errors.missingId');
      }

      if (!navigationManagerRef.current) {
        throw new Error('team.errors.managerNotReady');
      }

      console.log('[NFTSelection] Confirming selection:', selected);
      const sessionDetails = await getGameDetails(gameId);
      if (sessionDetails?.mode_id === PLAYHUB_COMPETITIVE_MODE_ID) {
        await lockCompetitiveCards(gameId, selected);
      }
      
      // Stop hand polling if still active
      if (handPollIntervalRef.current) {
        clearInterval(handPollIntervalRef.current);
        handPollIntervalRef.current = null;
      }

      await navigationManagerRef.current.updatePlayerSelection(selected);
      console.log('[NFTSelection] Selection confirmed successfully');

  // Add a direct check after a short delay as backup
      setTimeout(async () => {
    if (!gameId || waiting) return;
        
        try {
          console.log('[NFTSelection] Backup check: Verifying both players completed');
          const cardState = await getCardGameSessionState(gameId);
          if (cardState) {
            if (cardState.selected_creatures?.['0']?.length === 3 && cardState.selected_creatures?.['1']?.length === 3) {
      console.log('[NFTSelection] 🎯 BACKUP NAVIGATION: Both players completed, navigating...');
      navigate(`/game-initializing/${gameId}`);
            }
          }
        } catch (err) {
          console.error('[NFTSelection] Backup check error:', err);
        }
      }, 1000);

  // Add a second backup check with longer delay
      setTimeout(async () => {
    if (!gameId || waiting) return;
        
        try {
          console.log('[NFTSelection] Extended backup check: Final verification');
          const cardState = await getCardGameSessionState(gameId);
          if (cardState) {
            if (cardState.selected_creatures?.['0']?.length === 3 && cardState.selected_creatures?.['1']?.length === 3) {
      console.log('[NFTSelection] 🎯 EXTENDED BACKUP NAVIGATION: Both players completed, navigating...');
      navigate(`/game-initializing/${gameId}`);
            }
          }
        } catch (err) {
          console.error('[NFTSelection] Extended backup check error:', err);
        }
      }, 3000);

    } catch (error: any) {
      console.error('[NFTSelection] Error confirming selection:', error);
      setError(error.message === 'team.errors.missingId' || error.message === 'team.errors.managerNotReady'
        ? { key: error.message }
        : { key: 'team.errors.confirmFailed', params: { reason: error.message ?? '' } });
      setIsConfirming(false);
    }
  };

  const handleShuffleTrainingHand = () => {
    if (!isBotMode || isConfirming) return;
    clearBotCreatureSelection();
    setSelected([]);
    setDealtCreatures(dealTrainingHand());
  };

  // Render loading state
  const errorText = error == null
    ? ''
    : typeof error === 'string'
      ? error
      : error.key === 'team.errors.identifyFailed' || error.key === 'team.errors.loadHandFailed' || error.key === 'team.errors.confirmFailed'
        ? t(error.key, error.params)
        : t(error.key);

  if (authError && !isBotMode) {
    return (
      <div className="arena-page flex min-h-[calc(100vh-var(--navbar-height))] items-center justify-center px-4">
        <ErrorRecoveryPanel title={t('team.authErrorTitle')} message={authError} onBack={() => navigate(backTarget)} backLabel={t('team.back')} />
      </div>
    );
  }

  if (isLoadingHand) {
    return (
      <div className="arena-page flex min-h-[calc(100vh-var(--navbar-height))] items-center justify-center px-4">
        <SpinnerEmblem label={t('team.loadingHand')} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="arena-page flex min-h-[calc(100vh-var(--navbar-height))] items-center justify-center px-4">
        <ErrorRecoveryPanel title={t('team.errorTitle')} message={errorText} onBack={() => navigate(backTarget)} onRetry={() => window.location.reload()} backLabel={t('team.back')} />
      </div>
    );
  }

  if (dealtCreatures.length === 0) {
    return (
      <div className="arena-page flex min-h-[calc(100vh-var(--navbar-height))] items-center justify-center px-4">
        <ErrorRecoveryPanel title={t('team.noCardsTitle')} message={t('team.noCards')} onBack={() => navigate(backTarget)} onRetry={() => window.location.reload()} backLabel={t('team.back')} />
      </div>
    );
  }

  return (
    <div className="arena-page min-h-[calc(100vh-var(--navbar-height))] px-4 py-8 text-white sm:px-6 lg:px-8">
      {/* Debug Panel — dev only */}
      {import.meta.env.DEV && !isBotMode && <GameStateDebug gameId={gameId || ''} className="fixed top-4 right-4 z-50" />}

      <div className="mx-auto w-full max-w-7xl">
        <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <button type="button" onClick={() => navigate(backTarget)} className="inline-flex min-h-11 w-fit items-center gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-slate-300 transition hover:text-white">
            <ArrowLeft className="h-4 w-4" aria-hidden />
            {t('team.back')}
          </button>
          {gameId && !isBotMode && <StatusBadge tone="violet">{t('team.liveBadge')}</StatusBadge>}
          {isBotMode && (
            <StatusBadge tone="amber">
              <Bot className="h-3.5 w-3.5" aria-hidden />
              {TRAINING_PREVIEW_ENABLED ? t(TRAINING_PREVIEW_KEY) : t('team.trainingBadge')}
            </StatusBadge>
          )}
        </div>

        <Panel className="relative overflow-hidden p-5 sm:p-8" glow>
          <div className="pointer-events-none absolute -right-12 -top-16 h-56 w-40 rotate-12 overflow-hidden rounded-xl border border-amber-200/12 opacity-20">
            <div className="card-back-face h-full w-full" aria-hidden>
              <img src="/logos/logo-header-dark.webp" alt="" width="520" height="388" className="card-back-crest" />
            </div>
          </div>
          <div className="mb-8 grid gap-6 border-b border-white/10 pb-6 lg:grid-cols-[1fr_auto] lg:items-center">
            <div className="text-center lg:text-left">
              <StatusBadge tone={selected.length === 3 ? 'green' : 'violet'} className="mb-4">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
                {selected.length === 3 ? t('team.readyBadge') : t('team.chooseBadge')}
              </StatusBadge>
              <h1 className="font-display text-4xl font-black text-slate-50">
                {isBotMode ? t('team.titleBot') : t('team.titlePvp')}
              </h1>
              <p className="mt-3 text-slate-300">
                {isBotMode
                  ? t('team.subtitleBot')
                  : t('team.subtitlePvp')}
              </p>
              {isBotMode && TRAINING_PREVIEW_ENABLED && (
                <p className="mt-2 text-sm text-amber-100/80">{t(CHAMPIONSHIP_KEY)}</p>
              )}
              {isBotMode && (
                <ArenaButton
                  type="button"
                  variant="ghost"
                  icon={<Dices className="h-4 w-4" aria-hidden />}
                  onClick={handleShuffleTrainingHand}
                  className="mt-4"
                  disabled={isConfirming}
                >
                  {t('team.shuffle')}
                </ArenaButton>
              )}
            </div>
            {!isBotMode && (
              <div className={cn('mx-auto grid h-28 w-28 place-items-center rounded-full border-4 bg-cyan-500/10 text-center shadow-[0_0_28px_rgba(34,211,238,0.16)] lg:mx-0', timer <= 10 ? 'border-amber-300 text-amber-100' : 'border-cyan-300/50 text-cyan-100')}>
                <div>
                  <Clock3 className="mx-auto mb-1 h-5 w-5" aria-hidden />
                  <div className="text-4xl font-black leading-none">{timer}</div>
                  <div className="text-[10px] font-bold uppercase tracking-normal">{timer === 0 ? t('team.expired') : t('team.sec')}</div>
                </div>
              </div>
            )}
          </div>

          {!isBotMode && timer === 0 && !waiting && (
            <div className="state-relic mb-6 rounded-xl border px-4 py-3 text-sm">
              {t('team.timerExpired')}
            </div>
          )}

          <div className="surface-obsidian mb-8 grid grid-cols-[repeat(auto-fit,minmax(118px,1fr))] justify-items-center gap-4 rounded-xl border p-4 sm:p-5">
            {dealtCreatures.map((card) => {
              const isSelected = selected.includes(card.id);
              return (
                <div
                  key={card.id}
                  className={cn(
                    'card-readable relative aspect-[921/1217] w-full max-w-[160px] rounded-xl transition duration-300',
                    waiting || isConfirming ? 'opacity-65' : 'hover:-translate-y-1 hover:scale-[1.03]',
                    isSelected && 'card-state-ring',
                  )}
                >
                  <Card
                    card={card}
                    onClick={() => toggleSelect(card.id)}
                    isSelected={isSelected}
                    isDisabled={waiting || isConfirming}
                    ariaLabel={t('team.cardAria', { card: card.name, state: isSelected ? t('team.cardStateSelected') : t('team.cardStateUnselected') })}
                  />
                  {isSelected && (
                    <div className="absolute right-2 top-2 z-10 grid h-8 w-8 place-items-center rounded-full border border-amber-200 bg-amber-400 text-black shadow-lg">
                      <CheckCircle2 className="h-5 w-5" aria-hidden />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="surface-obsidian rounded-xl border p-4 sm:p-5">
            <div className="grid gap-5 lg:grid-cols-[1fr_auto_auto] lg:items-center">
              <div>
                <h2 className="font-display text-2xl font-bold text-amber-200">{t('team.teamHeading', { n: selected.length })}</h2>
                <p className="mt-1 text-sm text-slate-400">
                  {isBotMode ? t('team.removeHintBot') : t('team.removeHintPvp')}
                </p>
                {selected.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-3">
                    {dealtCreatures
                      .filter(card => selected.includes(card.id))
                      .map(card => (
                        <div
                          key={`selected-${card.id}`}
                          className="relative aspect-[921/1217] w-20 overflow-hidden rounded-lg border-2 border-amber-300 shadow-[0_0_18px_rgba(246,184,59,0.22)] transition hover:border-red-300 sm:w-[86px]"
                        >
                          <Card
                            card={card}
                            onClick={() => toggleSelect(card.id)}
                            isSelected={true}
                            isDisabled={waiting || isConfirming}
                            ariaLabel={t('team.removeAria', { card: card.name })}
                          />
                        </div>
                      ))}
                  </div>
                )}
              </div>

              <div className="state-relic grid h-20 w-20 place-items-center rounded-xl border text-center">
                <div>
                  <div className="text-3xl font-black text-amber-200">{selected.length}/3</div>
                  <div className="text-[10px] font-bold uppercase tracking-normal text-slate-400">{t('team.selected')}</div>
                </div>
              </div>

              <div className="text-center">
                {waiting && !isBotMode ? (
                  <StatusBadge tone="green">{t('team.waiting')}</StatusBadge>
                ) : (
                  <ArenaButton
                    type="button"
                    onClick={handleConfirm}
                    disabled={selected.length !== 3}
                    loading={isConfirming}
                    size="lg"
                  >
                    {isConfirming ? t('team.confirming') : isBotMode ? t('team.startTraining', { n: selected.length }) : t('team.confirmSelection', { n: selected.length })}
                  </ArenaButton>
                )}
              </div>
            </div>
          </div>
        </Panel>
      </div>
    </div>
  );
};

export default NFTSelectionSimplified;
