import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import OpenDuels from '../components/competition/OpenDuels.js';
import { ArenaButton, Input, PageShell, Panel } from '../components/ui/index.js';
import { duelAccountPath, invitationCode } from '../game/duelInvitation.js';
import { useAuth } from '../hooks/useAuth.js';
import { competitive, competitiveErrorCode, competitiveErrorKey, openDuels, publishDuel, type CompetitiveErrorCode } from '../services/competitiveService.js';

export default function CasualDuels({ publicLobby = false }: { publicLobby?: boolean }) {
  const { t } = useTranslation();
  const { user, loading } = useAuth();
  const player = user && !user.isGuest ? user.id : null;
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const invitation = params.get('join') ?? '';
  const [room, setRoom] = useState(invitation);
  const [turnSeconds, setTurnSeconds] = useState<30 | 45>(45);
  const [invitedTime, setInvitedTime] = useState<number>();
  const roomCode = invitationCode(room);
  const [activeRoom, setActiveRoom] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<CompetitiveErrorCode | ''>('');
  const [revision, setRevision] = useState(0);
  const sending = useRef(false);

  useEffect(() => { setRoom(invitation); setError(''); }, [invitation, publicLobby]);
  useEffect(() => {
    let live = true;
    setActiveRoom('');
    if (player) void competitive.queue('queue_status').then(status => {
      if (live) setActiveRoom(status.match?.matchId ?? '');
    }).catch(() => { /* Creating or joining also checks for an active room. */ });
    return () => { live = false; };
  }, [player]);

  useEffect(() => {
    let live = true;
    setInvitedTime(undefined);
    if (roomCode && !publicLobby) void openDuels(roomCode, 0, true).then(rows => {
      if (live) setInvitedTime(rows[0]?.turn_seconds);
    }).catch(() => {});
    return () => { live = false; };
  }, [roomCode, publicLobby]);

  async function enter(input?: string) {
    if (loading || sending.current) return;
    const code = input === undefined ? null : invitationCode(input);
    setError('');
    if (input !== undefined && !code) {
      setError('invitation_required');
      return;
    }
    if (!player) {
      navigate(duelAccountPath(code, publicLobby));
      return;
    }
    sending.current = true;
    setBusy(true);
    try {
      const match = code ? await competitive.joinCasual(code) : await competitive.createCasual(turnSeconds);
      if (publicLobby && !code) {
        try {
          await publishDuel(match.matchId);
        } catch {
          navigate(`/duel/${match.matchId}`, { state: { retryListing: true } });
          return;
        }
      }
      navigate(`/duel/${match.matchId}`);
    } catch (cause) {
      setError(competitiveErrorCode(cause));
      if (publicLobby) setRevision(value => value + 1);
      if (typeof cause === 'object' && cause !== null && 'code' in cause && cause.code === 'already_active') {
        const status = await competitive.queue('queue_status').catch(() => null);
        setActiveRoom(status?.match?.matchId ?? '');
      }
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }

  const joinForm = (
    <Panel className="space-y-4 p-6">
      <h2 className="text-xl font-bold">{invitation ? t('duels.inviteHeading') : t('duels.joinFriend')}</h2>
      <form className="space-y-4" onSubmit={event => { event.preventDefault(); void enter(room); }}>
        <label className="block">{t('duels.inviteLabel')}
          <Input className="mt-2" autoCapitalize="none" autoComplete="off" spellCheck={false} required value={room} onChange={event => setRoom(event.target.value)} />
        </label>
        {invitedTime && <p>{t('duels.secondsPerTurn', { seconds: invitedTime })}</p>}
        <ArenaButton type="submit" loading={busy} disabled={loading || !room.trim() || Boolean(activeRoom)}>
          {player ? t('openDuels.join') : t('duels.signInJoin')}
        </ArenaButton>
      </form>
    </Panel>
  );

  return <PageShell contentClassName="max-w-2xl space-y-5">
    <h1 className="text-4xl font-bold">{publicLobby ? t('invite.publicDuels') : t('duels.title')}</h1>
    <nav aria-label={t('duels.navAria')} className="flex flex-wrap gap-3">
      <NavLink end to="/duels/public" className="duel-lobby-link">{t('invite.publicDuels')}</NavLink>
      <NavLink end to="/duels" className="duel-lobby-link">{t('duels.navPrivate')}</NavLink>
      <Link to="/watch" className="duel-lobby-link">{t('duels.watchLive')}</Link>
    </nav>
    <p>{publicLobby ? t('duels.introPublic') : t('duels.introPrivate')}</p>
    {activeRoom && <Panel className="space-y-2 p-6" role="status">
      <h2 className="text-xl font-bold">{t('duels.activeHeading')}</h2>
      <Link className="text-cyan-200 underline" to={`/duel/${activeRoom}`}>{t('duels.returnToDuel')}</Link>
    </Panel>}
    {publicLobby ? <OpenDuels selected={invitationCode(invitation) ?? ''} signedIn={Boolean(player)} disabled={loading || busy || Boolean(activeRoom)}
      revision={revision} onJoin={code => void enter(code)} /> : invitation && joinForm}
    <Panel className="space-y-4 p-6">
      <h2 className="text-xl font-bold">{publicLobby ? t('duels.createPublicHeading') : t('duels.createPrivateHeading')}</h2>
      <label className="block">{t('duels.timePerTurn')} <select className="ml-2 rounded bg-slate-900 p-2" value={turnSeconds} onChange={e => setTurnSeconds(e.target.value === '30' ? 30 : 45)}>
        <option value="45">{t('duels.seconds45')}</option><option value="30">{t('duels.seconds30')}</option>
      </select></label>
      <p>{publicLobby ? t('duels.roomOpenPublic') : t('duels.roomOpenPrivate')}</p>
      <p className="text-sm text-slate-300">{t('duels.spectatorNote')}</p>
      <ArenaButton loading={busy} disabled={loading || Boolean(activeRoom)} onClick={() => void enter()}>
        {publicLobby ? (player ? t('duels.createPublicButton') : t('duels.signInCreatePublic')) : (player ? t('duels.createDuelButton') : t('duels.signInCreateDuel'))}
      </ArenaButton>
    </Panel>
    {!publicLobby && !invitation && joinForm}
    {error && <p role="alert" className="text-red-200">{t(competitiveErrorKey(error))}</p>}
  </PageShell>;
}
