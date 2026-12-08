import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { OPEN_DUELS_PER_PAGE, openDuels, type OpenDuel } from '../../services/competitiveService.js';
import { ArenaButton, Panel } from '../ui/index.js';

export default function OpenDuels({ selected, signedIn, disabled, revision, onJoin }: {
  selected: string; signedIn: boolean; disabled: boolean; revision: number; onJoin: (code: string) => void;
}) {
  const { t } = useTranslation();
  const [rooms, setRooms] = useState<OpenDuel[] | null>(null);
  const [error, setError] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [offset, setOffset] = useState(0);
  const [picked, setPicked] = useState<OpenDuel | null>(null);
  useEffect(() => {
    let live = true;
    let pending = false;
    const read = async () => {
      if (pending || document.hidden) return;
      pending = true;
      try {
        const [next, target] = await Promise.all([openDuels(undefined, offset), selected ? openDuels(selected) : []]);
        if (live) { setRooms(next); setPicked(target[0] ?? null); setError(false); }
      } catch {
        if (live) setError(true);
      } finally { pending = false; }
    };
    void read();
    const timer = window.setInterval(() => void read(), 6000);
    document.addEventListener('visibilitychange', read);
    window.addEventListener('focus', read);
    return () => {
      live = false;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', read);
      window.removeEventListener('focus', read);
    };
  }, [refresh, revision, offset, selected]);

  const available = rooms?.slice(0, OPEN_DUELS_PER_PAGE).filter(room => Date.parse(room.expires_at) > Date.now());
  if (picked && picked.match_id === selected && Date.parse(picked.expires_at) > Date.now() && available && !available.some(room => room.match_id === selected)) available.unshift(picked);
  return <Panel className="space-y-4 p-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-xl font-bold">{t('openDuels.title')}</h2>
      <button type="button" className="min-h-11 text-cyan-200 underline" onClick={() => setRefresh(value => value + 1)}>{t('openDuels.refresh')}</button>
    </div>
    {error ? <p role="alert">{t('openDuels.refreshError')}</p> : !available ? <p role="status">{t('openDuels.loading')}</p> : <>
      {selected && !available.some(room => room.match_id === selected) && <p role="status">{t('openDuels.selectedClosed')}</p>}
      {!available.length ? <p>{offset ? t('openDuels.emptyPage') : t('openDuels.empty')}</p> :
        <ul className="divide-y divide-white/15">{available.map(room => {
          const label = t('openDuels.roomLabel', { code: room.match_id.slice(0, 8).toUpperCase() });
          return <li key={room.match_id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div><strong>{label}</strong>{room.match_id === selected && <span className="ml-2 text-amber-200">{t('openDuels.yourSelection')}</span>}
              <p className="text-sm text-slate-300">{t('openDuels.turnSeconds', { seconds: room.turn_seconds ?? 30 })} · <time dateTime={room.expires_at}>{t('openDuels.openUntil', { time: new Date(room.expires_at).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}) })}</time></p>
            </div>
            <ArenaButton disabled={disabled} aria-label={signedIn ? t('openDuels.joinAria', { label }) : t('openDuels.signInJoinAria', { label })} onClick={() => onJoin(room.match_id)}>
              {signedIn ? t('openDuels.join') : t('openDuels.signInToJoin')}
            </ArenaButton>
          </li>;
        })}</ul>}
      {(offset > 0 || (rooms && rooms.length > OPEN_DUELS_PER_PAGE)) && <div className="flex gap-3">
        <ArenaButton variant="ghost" disabled={!offset} onClick={() => { setRooms(null); setOffset(value => Math.max(0, value - OPEN_DUELS_PER_PAGE)); }}>{t('openDuels.previous')}</ArenaButton>
        <ArenaButton variant="ghost" disabled={!rooms || rooms.length <= OPEN_DUELS_PER_PAGE} onClick={() => { setRooms(null); setOffset(value => value + OPEN_DUELS_PER_PAGE); }}>{t('openDuels.more')}</ArenaButton>
      </div>}
    </>}
  </Panel>;
}
