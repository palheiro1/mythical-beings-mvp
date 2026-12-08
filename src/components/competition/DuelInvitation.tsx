import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Trans, useTranslation } from 'react-i18next';
import { duelLobbyPath } from '../../game/duelInvitation.js';
import { openDuels, publishDuel } from '../../services/competitiveService.js';
import { ArenaButton } from '../ui/index.js';

export default function DuelInvitation({ matchId, retryListing = false }: { matchId: string; retryListing?: boolean }) {
  const { t } = useTranslation();
  const url = new URL(duelLobbyPath(matchId), window.location.origin).href;
  const [notice, setNotice] = useState('');
  const [listed, setListed] = useState<boolean | null>(null);
  const [publishing, setPublishing] = useState(false);
  /** Stable invite-error key (see `invite.checkFailed` / `invite.listFailed`), translated at render. */
  const [listingError, setListingError] = useState<'invite.checkFailed' | 'invite.listFailed' | ''>('');
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    let live = true;
    setListed(null);
    setListingError('');
    void openDuels(matchId).then(rooms => {
      if (live) setListed(rooms.some(room => room.match_id === matchId));
    }).catch(() => {
      if (live) setListingError('invite.checkFailed');
    });
    return () => { live = false; };
  }, [matchId]);

  async function publish() {
    setPublishing(true);
    setListingError('');
    try {
      await publishDuel(matchId);
      setListed(true);
    } catch {
      setListingError('invite.listFailed');
    } finally { setPublishing(false); }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setNotice(t('invite.copied'));
    } catch {
      field.current?.select();
      setNotice(t('invite.copyFallback'));
    }
  }
  async function share() {
    try {
      await navigator.share({ title: t('invite.shareTitle'), text: t('invite.shareText'), url });
    } catch (cause) {
      if (!(cause instanceof Error && cause.name === 'AbortError')) await copy();
    }
  }
  return <div className="space-y-3">
    <h2 className="text-2xl font-bold">{listed ? t('invite.listedTitle') : t('invite.inviteTitle')}</h2>
    {listed ? <p role="status"><Trans i18nKey="invite.listedNotice" components={{ link: <Link to="/duels/public" className="text-cyan-200 underline" /> }} /></p>
      : <p>{t('invite.sendLink')}</p>}
    {listingError && <p role="alert" className="text-red-200">{t(listingError)}</p>}
    {retryListing && listed === false && !listingError && <p role="alert">{t('invite.retryListing')}</p>}
    <label className="block">{t('invite.linkLabel')}
      <input ref={field} className="mt-2 w-full rounded border border-white/20 bg-slate-950 p-3" value={url} readOnly onFocus={event => event.target.select()} />
    </label>
    <div className="flex flex-wrap gap-3">
      <ArenaButton onClick={() => void copy()}>{t('invite.copyButton')}</ArenaButton>
      {typeof navigator.share === 'function' && <ArenaButton variant="ghost" onClick={() => void share()}>{t('invite.shareButton')}</ArenaButton>}
      {listed !== true && <ArenaButton variant="ghost" loading={publishing} disabled={listed === null && !listingError} onClick={() => void publish()}>{t('invite.publishButton')}</ArenaButton>}
    </div>
    {notice && <p role="status">{notice}</p>}
  </div>;
}
