import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { creatures } from '@mythicalb/wisdom-duel-engine/catalog';
import CardDetailOverlay from '../components/CardDetailOverlay.js';
import TrainingCard, { type DisplayCard } from '../components/training/TrainingCard.js';
import ChallengeArena from '../components/competition/ChallengeArena.js';
import DuelCallControls from '../components/competition/DuelCallControls.js';
import { useInvitationCall } from '../calls/useInvitationCall.js';
import DuelInvitation from '../components/competition/DuelInvitation.js';
import { ArenaButton, PageShell, Panel } from '../components/ui/index.js';
import { useAuth } from '../hooks/useAuth.js';
import { useCompetitiveMatch } from '../hooks/useCompetitiveMatch.js';
import { useTranslation, Trans } from 'react-i18next';
import {
  competitive,
  competitiveErrorCode,
  competitiveErrorKey,
  competitiveWalletConfig,
  formatGem,
  type CompetitiveErrorCode,
  type WisdomMatchView,
} from '../services/competitiveService.js';

function Countdown({ deadline, serverNow }: { deadline: string; serverNow: string }) {
  const [remaining, setRemaining] = useState(0);
  useEffect(() => {
    const start = performance.now(),
      initial = Date.parse(deadline) - Date.parse(serverNow);
    const update = () => setRemaining(Math.max(0, Math.ceil((initial - (performance.now() - start)) / 1000)));
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [deadline, serverNow]);
  return <span className="tabular-nums">{remaining}s</span>;
}
function Preparation({
  match,
  serverNow,
  refresh,
}: {
  match: WisdomMatchView;
  serverNow: string;
  refresh: () => Promise<void>;
}) {
  const { t } = useTranslation();
  const [selected, setSelected] = useState<string[]>([]),
    [busy, setBusy] = useState(false),
    [error, setError] = useState<CompetitiveErrorCode | ''>(''),
    [acknowledged, setAcknowledged] = useState(false),
    [txHash, setTxHash] = useState(''),
    [deferredCards, setDeferredCards] = useState<{ cardId: string; amount: string }[] | null>(null),
    [cardRecipient, setCardRecipient] = useState(''),
    [cardClaimHash, setCardClaimHash] = useState('');
  const [inspectedCard, setInspectedCard] = useState<DisplayCard | null>(null);
  const closeInspection = useCallback(() => setInspectedCard(null), []);
  const { polygonWallet, connectPolygonWallet, user } = useAuth();
  const { state: navigationState } = useLocation();
  const cardOnly = match.mode === 'wager' && match.stakeAtomic === '0';
  const storageKey = `wisdom-economy:${user?.id}:${match.matchId}`;
  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) setTxHash(JSON.parse(saved).txHash);
    } catch {
      /* optional recovery record */
    }
  }, [storageKey]);
  const run = async (operation: () => Promise<unknown>) => {
    setBusy(true);
    setError('');
    try {
      await operation();
      await refresh();
    } catch (e) {
      setError(competitiveErrorCode(e));
    } finally {
      setBusy(false);
    }
  };
  const transact = async (kind: 'deposit' | 'lock' | 'settle' | 'refund') => {
    const { executeWisdomWager } = await import('@mythicalb/sdk/wisdom-duel-wallet');
    const result = await executeWisdomWager(
      competitive,
      competitiveWalletConfig(true, cardOnly),
      match.matchId,
      kind,
      (hash) => {
        setTxHash(hash);
        try {
          localStorage.setItem(storageKey, JSON.stringify({ txHash: hash, kind }));
        } catch {
          /* Receipt can also be reconciled by the server. */
        }
      },
    );
    return result;
  };
  const retryReceipt = async () => {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
    if (saved)
      await competitive.invoke('wager', {
        action: 'wager_verify',
        matchId: match.matchId,
        kind: saved.kind,
        txHash: saved.txHash,
      });
  };
  const outcomeFinished = match.status === 'finished';
  return (
    <Panel className="space-y-4 p-6">
      {match.roomRules && <p>{t('duels.secondsPerTurn', { seconds: match.turnSeconds ?? '' })}</p>}
      {match.status === 'waiting' && match.mode === 'casual' ? <DuelInvitation matchId={match.matchId} retryListing={navigationState?.retryListing === true} /> : null}
      {match.status === 'waiting' && match.mode === 'wager' ? (
        <>
          <h2 className="text-2xl font-bold">{t('match.inviteHeading')}</h2>
          <label className="block">
            {t('match.roomLink')}
            <input
              className="mt-2 w-full rounded border border-white/20 bg-slate-950 p-3"
              readOnly
              value={`${location.origin}/${cardOnly ? 'hardcore' : 'wagers'}?join=${match.matchId}&mode=${match.mode}`}
              onFocus={(e) => e.target.select()}
            />
          </label>
        </>
      ) : null}
      {match.status === 'confirming' ? (
        <>
          <p>
            <Trans
              i18nKey="match.acceptIn"
              components={{ countdown: <Countdown deadline={match.deadline} serverNow={serverNow} /> }}
            />
          </p>
          <ArenaButton
            disabled={match.accepted || busy}
            onClick={() => void run(() => competitive.queue('queue_accept', { matchId: match.matchId }))}
          >
            {t('match.accept')}
          </ArenaButton>
        </>
      ) : null}
      {match.mode === 'wager' ? (
        <>
          {!cardOnly && <p className="text-lg">
            {t('match.stakeLabel')}{' '}
            <strong>{formatGem(match.stakeAtomic ?? '0', match.tokenDecimals ?? 18)} GEM</strong>
          </p>}
          {!polygonWallet ? (
            <ArenaButton loading={busy} onClick={() => void run(connectPolygonWallet)}>
              {t('wager.linkWallet')}
            </ArenaButton>
          ) : null}
          {match.status === 'depositing' ? (
            <>
              <p>
                {cardOnly ? t('match.depositRiskCard') : t('match.depositRiskGems')}
              </p>
              {!match.deposited ? (
                <label className="flex gap-3">
                  <input
                    type="checkbox"
                    checked={acknowledged}
                    onChange={(e) => setAcknowledged(e.target.checked)}
                  />
                  {cardOnly ? t('match.acknowledgeCard') : t('match.acknowledgeGems')}
                </label>
              ) : null}
              <ArenaButton
                loading={busy}
                disabled={!polygonWallet || match.deposited || !acknowledged}
                onClick={() => void run(() => transact('deposit'))}
              >
                {match.deposited ? t('match.deposited') : cardOnly ? t('match.depositHardcore') : t('match.depositGems')}
              </ArenaButton>
              <p>
                {match.opponentDeposited ? t('match.opponentDeposited') : t('match.waitingOpponentDeposit')}
              </p>
            </>
          ) : null}
          {match.status === 'locking' ? (
            <>
              <p>{t('match.teamsLocked')}</p>
              {cardOnly && <p>{t('match.cardsAtRisk', { cards: match.selection?.map(id => creatures.find(c => c.id === id)?.name ?? id).join(', ') ?? '' })}</p>}
              <ArenaButton
                loading={busy}
                disabled={match.locked}
                onClick={() => void run(() => transact('lock'))}
              >
                {match.locked ? t('match.locked') : t('match.lockCards')}
              </ArenaButton>
              <p>
                {match.opponentLocked
                  ? t('match.opponentLocked')
                  : t('match.waitingOpponentLock')}
              </p>
            </>
          ) : null}
          {(outcomeFinished || match.status === 'cancelled') &&
          ['ready', 'refund_pending'].includes(match.settlementStatus) ? (
            <div className="flex flex-wrap gap-3">
              <ArenaButton
                loading={busy}
                onClick={() =>
                  void run(() =>
                    transact(
                      match.settlementStatus === 'refund_pending' || match.status === 'cancelled'
                        ? 'refund'
                        : 'settle',
                    ),
                  )
                }
              >
                {t('match.settle')}
              </ArenaButton>
            </div>
          ) : null}
          {['finalized', 'refunded'].includes(match.settlementStatus) ? (
            <div className="space-y-3">
              <p role="status">
                {match.settlementStatus === 'refunded' ? t('match.refunded') : t('match.settled')}
              </p>
              <p>{t('match.deferredIntro')}</p>
              <ArenaButton
                variant="ghost"
                loading={busy}
                onClick={() =>
                  void run(async () => {
                    const { getWisdomDeferredCards } = await import('@mythicalb/sdk/wisdom-duel-wallet');
                    setDeferredCards(await getWisdomDeferredCards(competitiveWalletConfig(true, cardOnly), match.matchId));
                  })
                }
              >
                {t('match.checkDeferred')}
              </ArenaButton>
              {deferredCards?.length === 0 ? (
                <p role="status">{t('match.noDeferred')}</p>
              ) : null}
              {deferredCards && deferredCards.length > 0 ? (
                <>
                  <label className="block">
                    {t('match.recipientLabel')}
                    <input
                      className="mt-2 w-full rounded border border-white/20 bg-slate-950 p-3"
                      value={cardRecipient}
                      onChange={(event) => setCardRecipient(event.target.value)}
                      placeholder="0x…"
                    />
                  </label>
                  <p>{t('match.recipientHint')}</p>
                  {deferredCards.map(({ cardId, amount }) => (
                    <ArenaButton
                      key={cardId}
                      loading={busy}
                      onClick={() =>
                        void run(async () => {
                          const { claimWisdomDeferredCard } =
                            await import('@mythicalb/sdk/wisdom-duel-wallet');
                          setCardClaimHash(
                            await claimWisdomDeferredCard(competitiveWalletConfig(true, cardOnly), cardId, cardRecipient),
                          );
                        })
                      }
                    >
                      {t('match.claimCard', { card: cardId, amount })}
                    </ArenaButton>
                  ))}
                </>
              ) : null}
              {cardClaimHash ? (
                <p role="status" className="break-all">
                  {t('match.claimSent', { hash: cardClaimHash })}
                </p>
              ) : null}
            </div>
          ) : null}
          {txHash ? (
            <div className="space-y-2">
              <p className="break-all text-sm">
                {t('match.txSent', { hash: txHash })}
              </p>
              <ArenaButton variant="ghost" loading={busy} onClick={() => void run(retryReceipt)}>
                {t('match.checkConfirmation')}
              </ArenaButton>
            </div>
          ) : null}
        </>
      ) : null}
      {match.status === 'selecting' ? (
        <>
          <h2 className="text-2xl font-bold">
            <Trans
              i18nKey="match.selectionHeading"
              components={{ countdown: <Countdown deadline={match.deadline} serverNow={serverNow} /> }}
            />
          </h2>
          <p>{t('match.selectionIntro1')}</p>
          <p>{t('match.selectionIntro2', { seconds: match.turnSeconds ?? 30 })}</p>
          <p>{t('match.selectionIntro3')}</p>
          <section className="wd wd-selection-grid rounded-xl p-4" aria-label={t('match.selectionGridAria')}>
            {(match.offer ?? []).map((id) => {
              const card = creatures.find((creature) => creature.id === id);
              if (!card) return null;
              const chosen = (match.selection ?? selected).includes(id);
              return (
                <article key={id} className={`wd-choice${chosen ? ' is-selected' : ''}`}>
                  <TrainingCard card={card} onInspect={setInspectedCard} />
                  <div className="wd-choice-copy">
                    <p className="wd-eyebrow">{card.element}</p>
                    <h3 className="text-xl">{card.name}</h3>
                    <p>{card.passiveAbility}</p>
                  </div>
                  <button
                    type="button"
                    className="wd-button"
                    disabled={Boolean(match.selection) || busy || (!chosen && selected.length === 3)}
                    aria-pressed={chosen}
                    aria-label={t('match.selectAria', { card: card.name })}
                    onClick={() =>
                      setSelected((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]))
                    }
                  >
                    {chosen ? t('match.selected') : t('match.chooseCreature')}
                  </button>
                </article>
              );
            })}
          </section>
          <CardDetailOverlay card={inspectedCard} open={!!inspectedCard} onClose={closeInspection} contextLabel={t('match.contextLabel')} />
          <ArenaButton
            loading={busy}
            disabled={Boolean(match.selection) || selected.length !== 3}
            onClick={() => void run(() => match.roomRules && match.mode === 'league' ? competitive.invoke('league', { action: 'ranked_select', boardProtocol: 1, matchId: match.matchId, creatureIds: selected }) : competitive.selection(match.matchId, selected))}
          >
            {match.selection ? t('match.teamConfirmed') : t('match.confirmTeam')}
          </ArenaButton>
          <p>{match.opponentSelected ? t('match.opponentConfirmed') : t('match.waitingTeam')}</p>
        </>
      ) : null}
      {['preparing', 'initializing'].includes(match.status) ? (
        <p role="status">{t('match.preparing')}</p>
      ) : null}
      {match.status === 'cancelled' ? (
        <p>
          {t('match.cancelled')}
          {match.mode === 'wager' ? t('match.cancelledRefundSuffix') : ''}
        </p>
      ) : null}
      {['waiting', 'depositing', 'selecting', 'locking'].includes(match.status) && match.mode !== 'league' && !challengeMatchId(match) ? (
        <ArenaButton
          variant="ghost"
          loading={busy}
          onClick={() => void run(() => competitive.cancelPreparation(match.matchId))}
        >
          {match.mode === 'casual' ? t('match.cancel') : t('match.cancelPreparation')}
        </ArenaButton>
      ) : null}
      {error ? (
        <p role="alert" className="text-red-200">
          {t(competitiveErrorKey(error))}
        </p>
      ) : null}
    </Panel>
  );
}

function challengeMatchId(match: WisdomMatchView | undefined) {
  return match && 'challengeId' in match && typeof match.challengeId === 'string' ? match.challengeId : null;
}

export default function CompetitiveMatch() {
  const { t } = useTranslation();
  const { matchId = '' } = useParams(),
    { user } = useAuth();
  const { data, error, sending, retryable, refresh, submit } = useCompetitiveMatch(matchId, user?.id ?? '');
  const projection = data?.projection;
  const challengeId = challengeMatchId(data?.match);
  const standingsPath = challengeId ? `/challenge?period=${challengeId}` : '/standings';
  const casualDuel = data?.match.mode === 'casual' && !challengeId;
  const match = data?.match;
  const canCall = casualDuel && match?.matchId === matchId && !!match.player2 && !!user &&
    (match.player1 === user.id || match.player2 === user.id) &&
    ['preparing','selecting','initializing','playing'].includes(match.status) && !projection?.outcome;
  const call = useInvitationCall(canCall ? matchId : null, user?.id);
  const callControls = call && <DuelCallControls model={call.model} view={call.view} />;
  const lobbyPath = casualDuel ? '/duels/public' : data?.match.mode === 'wager' ? (data.match.stakeAtomic === '0' ? '/hardcore' : '/wagers') : standingsPath;
  if (projection && user && data && data.match.status !== 'cancelled') {
    return <>
      <ChallengeArena key={matchId} projection={projection} playerId={user.id} lobbyPath={lobbyPath} casualDuel={casualDuel} callControls={callControls} ratingResult={data.match.ratingResult}
        sending={sending} retryable={retryable} error={error ? t(competitiveErrorKey(error)) : ''} send={submit} />
      {projection.outcome && data.match.mode === 'wager' && <PageShell><Preparation match={data.match} serverNow={data.serverNow} refresh={refresh} /></PageShell>}
    </>;
  }
  return (
    <PageShell contentClassName="space-y-5">
      <Link className="text-cyan-200" to={casualDuel || challengeId ? lobbyPath : '/competition'}>
        {casualDuel ? t('match.backDuels') : challengeId ? t('match.backChallenge') : t('match.backModes')}
      </Link>
      <h1 className="text-3xl font-bold">
        {!data ? t('match.titleFallback') : challengeId ? t('competitive.mode.weeklyTitle') : data.match.mode === 'league'
          ? t('competitive.mode.league')
          : data?.match.mode === 'wager'
            ? t('competitive.mode.wager')
            : t('competitive.mode.casual')}
      </h1>
      {callControls}
      {!data ? <p>{t('match.loading')}</p> : null}
      {error ? (
        <p role="alert" className="rounded border border-red-400/40 bg-red-950/40 p-3 text-red-100">
          {t(competitiveErrorKey(error))}
        </p>
      ) : null}
      {retryable ? (
        <ArenaButton loading={sending} onClick={() => void submit()}>
          {t('match.checkMove')}
        </ArenaButton>
      ) : null}
      {data && (!projection || (projection.outcome && data.match.mode === 'wager')) ? (
        <Preparation match={data.match} serverNow={data.serverNow} refresh={refresh} />
      ) : null}
    </PageShell>
  );
}
