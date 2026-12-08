import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArenaButton, PageShell, Panel } from '../components/ui/index.js';
import { useSpectatorFeed } from '../hooks/useSpectatorFeed.js';
import { listLiveDuels, LIVE_PAGE_SIZE, type DuelKind } from '../services/spectatorService.js';

const kindKeys: Record<DuelKind, 'competitive.mode.casual' | 'live.kindWeekly' | 'competitive.mode.league' | 'competitive.mode.wager'> = {
  casual: 'competitive.mode.casual',
  weekly: 'live.kindWeekly',
  league: 'competitive.mode.league',
  wager: 'competitive.mode.wager',
};

export default function LiveDuels() {
  const { t } = useTranslation();
  const [offset, setOffset] = useState(0);
  const read = useCallback(() => listLiveDuels(offset), [offset]);
  const { data, error, refresh } = useSpectatorFeed('wisdom-live-duels', read, undefined, String(offset));
  return <PageShell contentClassName="max-w-3xl space-y-5">
    <h1 className="text-4xl font-bold">{t('live.title')}</h1>
    <p>{t('live.intro')}</p>
    <Panel className="space-y-4 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-bold">{t('live.heading')}</h2>
        <button type="button" className="min-h-11 text-cyan-200 underline" onClick={refresh}>{t('live.refresh')}</button></div>
      {error && <p role="alert">{t('live.refreshError')}</p>}
      {!data && !error && <p role="status">{t('live.loading')}</p>}
      {data && !data.length && <p>{offset ? t('live.emptyPage') : t('live.empty')}</p>}
      {data && data.length > 0 && <ul className="divide-y divide-white/15">{data.slice(0, LIVE_PAGE_SIZE).map(duel =>
        <li key={duel.match_id} className="flex flex-wrap items-center justify-between gap-3 py-3">
          <div><strong>{t(kindKeys[duel.kind])} · {duel.match_id.slice(0,8).toUpperCase()}</strong>
            <p className="text-sm text-slate-300">{duel.paused ? t('live.paused') : t('live.live')} · {t('game.turn', { turn: duel.turn_number })}</p></div>
          <Link className="duel-lobby-link" aria-label={t('live.watchAria', { id: duel.match_id.slice(0,8).toUpperCase() })} to={`/watch/${duel.match_id}`}>{t('live.watch')}</Link>
        </li>)}</ul>}
      {data && (offset > 0 || data.length > LIVE_PAGE_SIZE) && <div className="flex gap-3">
        <ArenaButton variant="ghost" disabled={!offset} onClick={() => setOffset(n => Math.max(0, n-LIVE_PAGE_SIZE))}>{t('live.previous')}</ArenaButton>
        <ArenaButton variant="ghost" disabled={data.length <= LIVE_PAGE_SIZE} onClick={() => setOffset(n => n+LIVE_PAGE_SIZE)}>{t('live.more')}</ArenaButton>
      </div>}
    </Panel>
    <Link className="text-cyan-200 underline" to="/duels/public">{t('live.publicLink')}</Link>
  </PageShell>;
}
