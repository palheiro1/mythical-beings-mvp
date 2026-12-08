import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArenaButton, Input, PageShell, Panel } from '../components/ui/index.js';
import { useAuth } from '../hooks/useAuth.js';
import { competitive, competitiveErrorCode, competitiveErrorKey, HARDCORE_CONFIGURED, type CompetitiveErrorCode, type WisdomMatchView } from '../services/competitiveService.js';
export default function WagerLobby({hardcore = false}: {hardcore?: boolean}) {
  const { t } = useTranslation();
  const [params] = useSearchParams(),
    navigate = useNavigate(),
    { polygonWallet, connectPolygonWallet } = useAuth();
  const [stake, setStake] = useState(''),
    [room, setRoom] = useState(params.get('join') ?? ''),
    [busy, setBusy] = useState(false),
    [error, setError] = useState<CompetitiveErrorCode | ''>('');
  const act = async (join: boolean) => {
    setBusy(true);
    setError('');
    try {
      const match = join ? (hardcore ? await competitive.invoke<WisdomMatchView>('wager', {action:'hardcore_join', matchId:room.trim()}) : await competitive.joinWager(room.trim())) : hardcore ? await competitive.invoke<WisdomMatchView>('wager', {action:'hardcore_create'}) : await competitive.createWager(stake);
      navigate(`/duel/${match.matchId}`);
    } catch (e) {
      setError(competitiveErrorCode(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <PageShell contentClassName="max-w-3xl space-y-6">
      <Link className="text-cyan-200" to="/">
        {t('wager.back')}
      </Link>
      <h1 className="text-4xl font-bold">{hardcore ? t('wager.titleHardcore') : t('nav.wagers')}</h1>
      {hardcore ? <p>{t('wager.hardcoreIntro')}</p> : <>
      <p>
        {t('wager.intro1')}
      </p>
      <p>
        {t('wager.intro2')}
      </p>
      </>}
      {hardcore && !HARDCORE_CONFIGURED && <p role="status">{t('wager.awaitingContract')}</p>}
      {!polygonWallet ? (
        <ArenaButton onClick={() => void connectPolygonWallet().catch((e) => setError(competitiveErrorCode(e)))}>
          {t('wager.linkWallet')}
        </ArenaButton>
      ) : null}
      <Panel className="space-y-4 p-6">
        <h2 className="text-xl font-bold">{t('wager.createRoom')}</h2>
        {!hardcore && <label className="block">
            {t('wager.stakeLabel')}
            <Input
              className="mt-2"
              inputMode="numeric"
              value={stake}
              onChange={(e) => setStake(e.target.value.replace(/\D/g, ''))}
              placeholder={t('wager.stakePlaceholder')}
            />
        </label>}
        <ArenaButton
          loading={busy}
          disabled={!polygonWallet || (hardcore ? !HARDCORE_CONFIGURED : !stake)}
          onClick={() => void act(false)}
        >
          {t('wager.createInvite')}
        </ArenaButton>
      </Panel>
      <Panel className="space-y-4 p-6">
        <h2 className="text-xl font-bold">{t('wager.joinRoom')}</h2>
        <label className="block">
          {t('wager.roomCode')}
          <Input className="mt-2" value={room} onChange={(e) => setRoom(e.target.value)} />
        </label>
        <ArenaButton
          loading={busy}
          disabled={!room || !polygonWallet || (hardcore && !HARDCORE_CONFIGURED)}
          onClick={() => void act(true)}
        >
          {t('wager.enterRoom')}
        </ArenaButton>
      </Panel>
      {error ? (
        <p role="alert" className="text-red-200">
          {t(competitiveErrorKey(error))}
        </p>
      ) : null}
    </PageShell>
  );
}
