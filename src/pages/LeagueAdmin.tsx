import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { ArenaButton, PageShell, Panel } from '../components/ui/index.js';
import {
  competitive,
  competitiveErrorCode,
  competitiveErrorKey,
  formatGem,
  localDate,
  parseGem,
  type CompetitiveErrorCode,
} from '../services/competitiveService.js';

type Season = {
  id: string;
  name: string;
  status: string;
  budget_atomic: string;
  starts_at: string;
  ends_at: string;
  review_ends_at: string;
  funding_status: string;
  distribution_frozen: boolean;
  distribution: null | Array<{ playerId: string; beneficiary: string; amountAtomic: string }>;
  terms: { tokenDecimals: number };
};
type Dashboard = {
  controls: {
    league_entries: boolean;
    wager_entries: boolean;
    hardcore_entries: boolean;
    casual_entries: boolean;
    commands_enabled: boolean;
    recovery_enabled: boolean;
  };
  seasons: Season[];
  disputes: Array<{ id: string; season_id: string; reason: string }>;
  matches: Array<{ id: string; mode: string; status: string; settlementStatus: string }>;
  jobs: Array<{ id: number; kind: string; state: string; attempts: number; last_error: string | null }>;
  audit: Array<{ id: number; action: string; reason: string; created_at: string }>;
};
type Metrics = {
  queueCount: number;
  oldestQueueSeconds: number;
  confirmationMisses24h: number;
  selectionMisses24h: number;
  medianMatchSeconds: number | null;
  resignations: number;
  timeouts: number;
  firstPlayerWinRate: number | null;
  oldestPendingTransactionSeconds: number;
  heartbeatAgeSeconds: number;
  versionConflicts24h: number;
  creatures: Array<{ creature: string; games: number; score: number }>;
  trios: Array<{ trio: string[]; games: number; score: number }>;
  reviewSignals: unknown[];
};
type Metadata = { chainId: number; tokenDecimals: number; gemAddress: string };

/** Incident controls shown as toggle buttons; the label part is a stable key. */
const CONTROLS = [
  ['leagueEntries', 'league_entries', 'admin.controls.leagueEntries'],
  ['wagerEntries', 'wager_entries', 'admin.controls.wagerEntries'],
  ['hardcoreEntries', 'hardcore_entries', 'admin.controls.hardcoreEntries'],
  ['casualEntries', 'casual_entries', 'admin.controls.casualEntries'],
  ['commandsEnabled', 'commands_enabled', 'admin.controls.commandsEnabled'],
] as const;

/** Season-form fields; the label part is a stable key. */
const SEASON_FIELDS = [
  ['admin.formName', 'text'],
  ['admin.formStart', 'datetime-local'],
  ['admin.formBudget', 'text'],
  ['admin.formPool', 'text'],
] as const;

export default function LeagueAdmin() {
  const { t } = useTranslation();
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [data, setData] = useState<Dashboard | null>(null),
    [meta, setMeta] = useState<Metadata | null>(null),
    [error, setError] = useState<CompetitiveErrorCode | ''>(''),
    [busy, setBusy] = useState(false);
  const [name, setName] = useState(''),
    [start, setStart] = useState(''),
    [budget, setBudget] = useState(''),
    [pool, setPool] = useState(''),
    [reason, setReason] = useState(''),
    [selected, setSelected] = useState(''),
    [matchId, setMatchId] = useState(''),
    [playerId, setPlayerId] = useState(''),
    [tx, setTx] = useState(''),
    [kind, setKind] = useState<'fund' | 'finalize' | 'sweep'>('fund'),
    [prepared, setPrepared] = useState<unknown>(null),
    [confirm, setConfirm] = useState(false);
  const refresh = useCallback(async () => {
    setData(await competitive.invoke<Dashboard>('league-admin', { action: 'admin_dashboard' }));
  }, []);
  useEffect(() => {
    let live = true;
    void competitive
      .invoke<Dashboard>('league-admin', { action: 'admin_dashboard' })
      .then((d) => {
        if (live) setData(d);
      })
      .catch((e) => {
        if (live) setError(competitiveErrorCode(e));
      });
    void competitive
      .invoke<Metadata>('league-admin', { action: 'admin_economy_metadata' })
      .then((m) => {
        if (live) setMeta(m);
      })
      .catch(() => {
        /* Economic setup can be unavailable while incident controls remain usable. */
      });
    void competitive
      .invoke<Metrics>('league-admin', { action: 'admin_metrics' })
      .then((m) => {
        if (live) setMetrics(m);
      })
      .catch(() => {
        /* The dashboard reports current job and incident status independently. */
      });
    return () => {
      live = false;
    };
  }, []);

  const run = async (action: string, args: Record<string, unknown> = {}) => {
    setBusy(true);
    setError('');
    try {
      const result = await competitive.invoke('league-admin', { action, ...args });
      await refresh();
      return result;
    } catch (e) {
      setError(competitiveErrorCode(e));
    } finally {
      setBusy(false);
    }
  };
  const season = data?.seasons.find((s) => s.id === selected);
  const reasonValid = reason.trim().length >= 10;
  const create = () => {
    if (!meta) return;
    try {
      void run('admin_create_season', {
        name,
        startsAt: new Date(start).toISOString(),
        budgetAtomic: parseGem(budget, meta.tokenDecimals),
        poolAddress: pool,
        chainId: meta.chainId,
      });
    } catch (e) {
      setError(competitiveErrorCode(e));
    }
  };
  const fieldValues = [name, start, budget, pool];
  const fieldSetters = [setName, setStart, setBudget, setPool];
  return (
    <PageShell contentClassName="space-y-6">
      <Link to="/competition" className="text-cyan-200">
        {t('admin.back')}
      </Link>
      <h1 className="text-4xl font-bold">{t('admin.title')}</h1>
      {error ? (
        <p role="alert" className="text-red-200">
          {t(competitiveErrorKey(error))}
        </p>
      ) : null}
      {data ? (
        <>
          <Panel className="space-y-4 p-6">
            <h2 className="text-2xl font-bold">{t('admin.operationsHeading')}</h2>
            <label className="block">
              {t('admin.reasonLabel')}
              <textarea
                className="mt-2 w-full rounded bg-slate-950 p-3"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                maxLength={4000}
              />
            </label>
            <div className="flex flex-wrap gap-3">
              {CONTROLS.map(([key, field, label]) => (
                <ArenaButton
                  key={key}
                  loading={busy}
                  disabled={!reasonValid}
                  variant="secondary"
                  onClick={() => void run('admin_controls', { [key]: !data.controls[field], reason })}
                >
                  {data.controls[field] ? t('admin.suspend') : t('admin.allow')} {t(label)}
                </ArenaButton>
              ))}
            </div>
            <p>{t('admin.controlsNote')}</p>
          </Panel>
          <Panel className="space-y-4 p-6">
            <h2 className="text-2xl font-bold">{t('admin.seasonHeading')}</h2>
            <p>{t('admin.seasonIntro')}</p>
            <div className="grid gap-4 sm:grid-cols-2">
              {SEASON_FIELDS.map(([label, type], index) => (
                <label className="block" key={label}>
                  {t(label)}
                  <input
                    className="mt-2 w-full rounded bg-slate-950 p-3"
                    type={type}
                    value={fieldValues[index]}
                    onChange={(e) => fieldSetters[index](e.target.value)}
                  />
                </label>
              ))}
            </div>
            <ArenaButton
              loading={busy}
              disabled={!meta || !name.trim() || !start || !budget || !/^0x[0-9a-f]{40}$/i.test(pool)}
              onClick={create}
            >
              {t('admin.saveSeason')}
            </ArenaButton>
          </Panel>
          <label className="block">
            {t('admin.seasonLabel')}
            <select
              className="ml-3 rounded bg-slate-950 p-3"
              value={selected}
              onChange={(e) => {
                setSelected(e.target.value);
                setPrepared(null);
                setConfirm(false);
              }}
            >
              <option value="">{t('admin.selectOption')}</option>
              {data.seasons.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} · {s.status}
                </option>
              ))}
            </select>
          </label>
          {season ? (
            <Panel className="space-y-4 p-6">
              <h2 className="text-2xl font-bold">{season.name}</h2>
              <p>
                {t('admin.seasonWindow', {
                  start: localDate(season.starts_at),
                  end: localDate(season.ends_at),
                  budget: formatGem(season.budget_atomic, season.terms.tokenDecimals),
                  status: season.funding_status,
                })}
              </p>
              <p>{t('admin.claimsUntil', { date: localDate(season.review_ends_at) })}</p>
              <div className="flex flex-wrap gap-3">
                <ArenaButton
                  loading={busy}
                  disabled={season.status !== 'funded'}
                  onClick={() => void run('admin_activate', { seasonId: selected })}
                >
                  {t('admin.openFunded')}
                </ArenaButton>
                <ArenaButton
                  loading={busy}
                  disabled={season.status !== 'review' || season.distribution_frozen}
                  onClick={() => void run('admin_prepare_prizes', { seasonId: selected })}
                >
                  {t('admin.preparePrizes')}
                </ArenaButton>
              </div>
              {season.distribution ? (
                <>
                  <h3 className="text-xl font-bold">{t('admin.distributionHeading')}</h3>
                  <ul className="space-y-2">
                    {season.distribution.map((a) => (
                      <li key={a.playerId} className="break-all">
                        {a.beneficiary} · {formatGem(a.amountAtomic, season.terms.tokenDecimals)} GEM
                      </li>
                    ))}
                  </ul>
                  <label className="flex gap-3">
                    <input type="checkbox" checked={confirm} onChange={(e) => setConfirm(e.target.checked)} />
                    {t('admin.confirmDistribution')}
                  </label>
                  <ArenaButton
                    loading={busy}
                    disabled={!confirm || season.distribution_frozen}
                    onClick={() => void run('admin_approve_distribution', { seasonId: selected })}
                  >
                    {season.distribution_frozen ? t('admin.distributionApproved') : t('admin.approveDistribution')}
                  </ArenaButton>
                </>
              ) : null}
              <div className="space-y-3">
                <label>
                  {t('admin.multisigLabel')}
                  <select
                    className="ml-3 rounded bg-slate-950 p-3"
                    value={kind}
                    onChange={(e) => {
                      setKind(e.target.value as 'fund' | 'finalize' | 'sweep');
                      setPrepared(null);
                    }}
                  >
                    <option value="fund">{t('admin.multisigFund')}</option>
                    <option value="finalize">{t('admin.multisigFinalize')}</option>
                    <option value="sweep">{t('admin.multisigSweep')}</option>
                  </select>
                </label>
                <p>{t('admin.multisigNote')}</p>
                <ArenaButton
                  loading={busy}
                  onClick={() =>
                    void run('admin_pool_transaction', { seasonId: selected, kind }).then((result) => {
                      if (result) setPrepared(result);
                    })
                  }
                >
                  {t('admin.prepareTransaction')}
                </ArenaButton>
                {prepared ? (
                  <details open>
                    <summary>{t('admin.preparedSummary')}</summary>
                    <pre className="max-h-80 overflow-auto whitespace-pre-wrap break-all rounded bg-slate-950 p-4 text-xs">
                      {JSON.stringify(prepared, null, 2)}
                    </pre>
                  </details>
                ) : null}
                <label className="block">
                  {t('admin.txHashLabel')}
                  <input
                    className="mt-2 w-full rounded bg-slate-950 p-3"
                    value={tx}
                    onChange={(e) => setTx(e.target.value)}
                  />
                </label>
                <ArenaButton
                  loading={busy}
                  disabled={!/^0x[0-9a-f]{64}$/i.test(tx)}
                  onClick={() =>
                    void run('admin_verify_transaction', { seasonId: selected, kind, txHash: tx })
                  }
                >
                  {t('admin.verifyNetwork')}
                </ArenaButton>
              </div>
              <label className="block">
                {t('admin.invalidateLabel')}
                <input
                  className="mt-2 w-full rounded bg-slate-950 p-3"
                  value={matchId}
                  onChange={(e) => setMatchId(e.target.value)}
                />
              </label>
              <ArenaButton
                variant="ghost"
                loading={busy}
                disabled={!matchId || !reasonValid || season.distribution_frozen}
                onClick={() => void run('admin_invalidate_result', { seasonId: selected, matchId, reason })}
              >
                {t('admin.invalidate')}
              </ArenaButton>
              <label className="block">
                {t('admin.eligibilityLabel')}
                <input
                  className="mt-2 w-full rounded bg-slate-950 p-3"
                  value={playerId}
                  onChange={(e) => setPlayerId(e.target.value)}
                  placeholder={t('admin.accountPlaceholder')}
                />
              </label>
              <div className="flex flex-wrap gap-3">
                {[true, false].map((sanctioned) => (
                  <ArenaButton
                    key={String(sanctioned)}
                    variant="ghost"
                    loading={busy}
                    disabled={!playerId || !reasonValid || season.distribution_frozen}
                    onClick={() =>
                      void run('admin_sanction', { seasonId: selected, playerId, sanctioned, reason })
                    }
                  >
                    {sanctioned ? t('admin.sanction') : t('admin.unsanction')}
                  </ArenaButton>
                ))}
              </div>
            </Panel>
          ) : null}
          <Panel className="space-y-4 p-6">
            <h2 className="text-2xl font-bold">{t('admin.disputesHeading')}</h2>
            {data.disputes.length ? (
              data.disputes.map((d) => (
                <div className="space-y-2" key={d.id}>
                  <p>{d.reason}</p>
                  <ArenaButton
                    size="sm"
                    loading={busy}
                    disabled={!reasonValid}
                    onClick={() =>
                      void run('admin_resolve_dispute', { seasonId: d.season_id, disputeId: d.id, reason })
                    }
                  >
                    {t('admin.resolveDispute')}
                  </ArenaButton>
                </div>
              ))
            ) : (
              <p>{t('admin.noDisputes')}</p>
            )}
          </Panel>
          <Panel className="space-y-4 p-6">
            <h2 className="text-2xl font-bold">{t('admin.matchesHeading')}</h2>
            {data.matches.map((m) => (
              <div className="space-y-2" key={m.id}>
                <p className="break-all">
                  {m.id} · {m.mode} · {m.status} · {m.settlementStatus}
                </p>
                <Link className="text-cyan-200 underline" to={`/replay/${m.id}`}>
                  {t('admin.reviewEvents')}
                </Link>
                {m.status === 'suspended' ? (
                  <ArenaButton
                    size="sm"
                    loading={busy}
                    disabled={!reasonValid}
                    onClick={() => void run('admin_resume', { matchId: m.id, reason })}
                  >
                    {t('admin.resumeMatch')}
                  </ArenaButton>
                ) : null}
              </div>
            ))}
            <p>
              {t('admin.jobsSummary', { n: data.jobs.length, errored: data.jobs.filter((j) => j.last_error).length })}
            </p>
            {data.jobs
              .filter((job) => job.state === 'review')
              .map((job) => (
                <div key={job.id} className="space-y-2">
                  <p>
                    {t('admin.jobLine', {
                      id: job.id,
                      kind: job.kind,
                      attempts: job.attempts,
                      error: job.last_error ?? '',
                    })}
                  </p>
                  <ArenaButton
                    size="sm"
                    disabled={!reasonValid}
                    loading={busy}
                    onClick={() => void run('admin_retry_job', { jobId: job.id, reason })}
                  >
                    {t('admin.retryJob')}
                  </ArenaButton>
                </div>
              ))}
          </Panel>
          {metrics ? (
            <Panel className="space-y-3 p-6">
              <h2 className="text-2xl font-bold">{t('admin.metricsHeading')}</h2>
              <p>
                {t('admin.queueLine', {
                  n: metrics.queueCount,
                  oldest: Math.round(metrics.oldestQueueSeconds),
                  misses: metrics.confirmationMisses24h,
                  selections: metrics.selectionMisses24h,
                })}
              </p>
              <p>
                {t('admin.durationLine', {
                  median: Math.round(metrics.medianMatchSeconds ?? 0),
                  resignations: metrics.resignations,
                  timeouts: metrics.timeouts,
                  conflicts: metrics.versionConflicts24h,
                })}
              </p>
              <p>
                {t('admin.winRateLine', {
                  rate: metrics.firstPlayerWinRate === null
                    ? t('admin.noData')
                    : `${Math.round(metrics.firstPlayerWinRate * 100)}%`,
                  pending: Math.round(metrics.oldestPendingTransactionSeconds),
                  heartbeat: Math.round(metrics.heartbeatAgeSeconds),
                })}
              </p>
              <p>
                {t('admin.signalsLine', { n: metrics.reviewSignals.length })}
              </p>
              <details>
                <summary>{t('admin.performanceSummary')}</summary>
                <ul className="space-y-2">
                  {metrics.creatures.map((c) => (
                    <li key={c.creature}>
                      {t('admin.creatureLine', { creature: c.creature, games: c.games, score: Math.round(c.score * 100) })}
                    </li>
                  ))}
                </ul>
                <ul className="mt-4 space-y-2">
                  {metrics.trios.map((trio) => (
                    <li key={trio.trio.join(',')}>
                      {t('admin.creatureLine', { creature: trio.trio.join(' / '), games: trio.games, score: Math.round(trio.score * 100) })}
                    </li>
                  ))}
                </ul>
              </details>
            </Panel>
          ) : null}
          <details>
            <summary className="cursor-pointer text-cyan-200">{t('admin.auditSummary')}</summary>
            <ul className="mt-3 space-y-2 text-sm">
              {data.audit.map((a) => (
                <li key={a.id}>
                  {localDate(a.created_at)} · {a.action} · {a.reason}
                </li>
              ))}
            </ul>
          </details>
          <ArenaButton
            variant="ghost"
            onClick={() => void refresh().catch((e) => setError(competitiveErrorCode(e)))}
          >
            {t('admin.refresh')}
          </ArenaButton>
        </>
      ) : (
        <p>{t('admin.verifyingAccess')}</p>
      )}
    </PageShell>
  );
}
