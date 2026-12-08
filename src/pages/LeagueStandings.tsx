import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Trans, useTranslation } from 'react-i18next';
import { ArenaButton, PageShell, Panel } from '../components/ui/index.js';
import { useAuth } from '../hooks/useAuth.js';
import {
  competitive,
  competitiveErrorCode,
  competitiveErrorKey,
  competitiveWalletConfig,
  formatGem,
  localDate,
  type CompetitiveErrorCode,
  type WisdomLeagueResponse,
} from '../services/competitiveService.js';
const reasons: Record<string, 'standings.reasons.games' | 'standings.reasons.opponents' | 'standings.reasons.wallet' | 'standings.reasons.sanction' | 'standings.reasons.review'> = {
  games: 'standings.reasons.games',
  opponents: 'standings.reasons.opponents',
  wallet: 'standings.reasons.wallet',
  sanction: 'standings.reasons.sanction',
  review: 'standings.reasons.review',
};
const statuses: Record<string, 'standings.statuses.preparation' | 'standings.statuses.funded' | 'standings.statuses.active' | 'standings.statuses.review' | 'standings.statuses.finalized'> = {
  preparation: 'standings.statuses.preparation',
  funded: 'standings.statuses.funded',
  active: 'standings.statuses.active',
  review: 'standings.statuses.review',
  finalized: 'standings.statuses.finalized',
};
export default function LeagueStandings() {
  const { t } = useTranslation();
  const { user, polygonWallet, connectPolygonWallet } = useAuth();
  const [data, setData] = useState<WisdomLeagueResponse | null>(null),
    [seasonId, setSeasonId] = useState(''),
    [error, setError] = useState<CompetitiveErrorCode | ''>(''),
    [busy, setBusy] = useState(false),
    [reason, setReason] = useState(''),
    [message, setMessage] = useState('');
  const refresh = useCallback(async () => {
    try {
      const next = await competitive.league(seasonId || undefined);
      setData(next);
      if (!seasonId && next.seasons.length) setSeasonId((next.seasons.find(s => s.status === 'active' && s.fundingStatus === 'finalized') ?? next.seasons.find(s => s.status === 'active') ?? next.seasons[0]).id);
    } catch (e) {
      setError(competitiveErrorCode(e));
    }
  }, [seasonId]);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  const season = data?.seasons.find((s) => s.id === seasonId),
    award = season?.allocations?.find((a) => a.playerId === user?.id);
  const funded = season?.fundingStatus === 'finalized' && season.budgetAtomic !== '0';
  const decimals = Number(season?.terms.tokenDecimals ?? 18);
  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError('');
    try {
      await action();
      await refresh();
    } catch (e) {
      setError(competitiveErrorCode(e));
    } finally {
      setBusy(false);
    }
  };
  const claim = async () => {
    if (!season || !award) return;
    const { claimWisdomPrize } = await import('@mythicalb/sdk/wisdom-duel-wallet');
    await claimWisdomPrize(competitive, competitiveWalletConfig(false), season, award.beneficiary, (hash) =>
      setMessage(t('standings.claimSent', { hash })),
    );
  };
  return (
    <PageShell contentClassName="space-y-6">
      <Link to="/" className="text-cyan-200">
        {t('standings.back')}
      </Link>
      <h1 className="text-4xl font-bold">{t('nav.standings')}</h1>
      <label className="block">
        {t('standings.seasonLabel')}
        <select
          className="ml-3 rounded border border-white/20 bg-slate-900 p-3"
          value={seasonId}
          onChange={(e) => setSeasonId(e.target.value)}
        >
          {data?.seasons.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </label>
      {!data?.seasons.length ? (
        <p>{t('standings.waitingFirst')}</p>
      ) : null}
      {season ? (
        <Panel className="space-y-3 p-6">
          <h2 className="text-2xl font-bold">
            {season.name} · {t(statuses[season.status])}
          </h2>
          <p>
            {localDate(season.startsAt)} — {localDate(season.endsAt)}
          </p>
          {funded && <p>
            <Trans
              i18nKey="standings.purse"
              values={{ amount: formatGem(season.budgetAtomic, decimals), deadline: localDate(season.reviewEndsAt) }}
              components={{ strong: <strong /> }}
            />
          </p>}
          {award ? (
            <div className="space-y-3">
              <p>
                <Trans
                  i18nKey="standings.award"
                  values={{ amount: formatGem(award.amountAtomic, decimals), address: award.beneficiary }}
                  components={{ strong: <strong />, span: <span className="break-all" /> }}
                />
              </p>
              <ArenaButton loading={busy} disabled={award.claimed} onClick={() => void run(claim)}>
                {award.claimed ? t('standings.claimed') : t('standings.claim')}
              </ArenaButton>
            </div>
          ) : null}
          <details>
            <summary className="cursor-pointer text-cyan-200">{t('standings.rulesSummary')}</summary>
            <div className="mt-3 space-y-2 text-sm">
              <p>
                {t('standings.rulesIntro')}
              </p>
              {funded && <p>
                {t('standings.rulesPrizes')}
              </p>}
              <p>
                {t('standings.rulesUnclaimed')}
              </p>
              <p>
                {t('standings.rulesClose', { zone: Intl.DateTimeFormat().resolvedOptions().timeZone })}
              </p>
            </div>
          </details>
        </Panel>
      ) : null}
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <caption className="sr-only">{t('standings.caption')}</caption>
          <thead>
            <tr className="border-b border-white/20">
              {(['standings.colPosition', 'standings.colPlayer', 'standings.colElo', 'standings.colGames', 'standings.colOpponents', ...(funded ? (['standings.colPrizes'] as const) : [])] as const).map((key) => (
                <th className="p-3" key={key} scope="col">
                  {t(key)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data?.standings.map((row, index) => (
              <tr key={row.playerId} className="border-b border-white/10">
                <td className="p-3">{index + 1}</td>
                <th className="p-3" scope="row">
                  {row.playerId === user?.id
                    ? t('game.you')
                    : (row.playerName ?? t('common.playerShort', { id: row.playerId.slice(0, 8) }))}
                </th>
                <td className="p-3">
                  {Math.round(Number(row.rating))}
                  {row.provisional ? t('standings.provisional') : ''}
                </td>
                <td className="p-3">{row.games}</td>
                <td className="p-3">{row.distinctOpponents}</td>
                {funded && <td className="p-3">
                  {row.eligibility.eligible
                    ? t('standings.eligible')
                    : row.eligibility.reasons.map((r) => t(reasons[r])).join('; ')}
                </td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap gap-3">
        <ArenaButton variant="ghost" loading={busy} onClick={() => void run(refresh)}>
          {t('standings.refresh')}
        </ArenaButton>
        {funded && user && !polygonWallet ? (
          <ArenaButton
            loading={busy}
            onClick={() =>
              void run(async () => {
                await connectPolygonWallet();
                if (season && ['active', 'funded'].includes(season.status))
                  await competitive.enroll(season.id);
              })
            }
          >
            {t('standings.linkWalletPrizes')}
          </ArenaButton>
        ) : null}
      </div>
      {user && season?.status === 'review' ? (
        <Panel className="space-y-4 p-6">
          <h2 className="text-2xl font-bold">{t('standings.disputeHeading')}</h2>
          <label className="block">
            {t('standings.disputeLabel')}
            <textarea
              className="mt-2 min-h-28 w-full rounded border border-white/20 bg-slate-950 p-3"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              maxLength={4000}
            />
          </label>
          <ArenaButton
            loading={busy}
            disabled={reason.trim().length < 10 || Date.now() >= Date.parse(season.reviewEndsAt)}
            onClick={() =>
              void run(async () => {
                await competitive.dispute(season.id, reason);
                setReason('');
                setMessage(t('standings.disputeSaved'));
              })
            }
          >
            {t('standings.disputeSubmit')}
          </ArenaButton>
          {data?.disputes.map((d) => (
            <p key={d.id}>
              {d.reason} · {d.state === 'open' ? t('standings.statuses.review') : d.resolution}
            </p>
          ))}
        </Panel>
      ) : null}
      {message ? (
        <p role="status" className="break-all text-emerald-200">
          {message}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-red-200">
          {t(competitiveErrorKey(error))}
        </p>
      ) : null}
    </PageShell>
  );
}
