import { useEffect, useRef, useState } from 'react';
import { Radio } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { BroadcastConnection } from '../../calls/BroadcastMedia.js';
import { watchCall, type BroadcastSource, type BroadcastState } from '../../services/invitationCall.js';
import './duelCall.css';

function PlayerFeed({ matchId, epoch, source, clientId }: { matchId: string; epoch: string; source: BroadcastSource; clientId: string }) {
  const { t } = useTranslation();
  const element = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const player = element.current;
    if (!player) return;
    setFailed(false);
    const connection = new BroadcastConnection({ matchId, epoch, clientId }, () => {
      player.srcObject = null;
      setFailed(true);
    });
    void connection.receive(source.id, stream => {
      player.srcObject = stream;
      void player.play().catch(() => { /* The native play control remains available. */ });
    });
    return () => { connection.close(); player.srcObject = null; };
  }, [matchId, epoch, clientId, source.id, attempt]);
  return <div className="wd-broadcast-feed">
    <strong>{t('spectator.feedLabel', { seat: source.seat })}{!source.video && t('spectator.audioOnly')}</strong>
    <video aria-label={t('spectator.feedAria', { seat: source.seat })} ref={element} controls autoPlay playsInline />
    {failed && <button type="button" onClick={() => setAttempt(n => n + 1)}>{t('spectator.reconnect', { seat: source.seat })}</button>}
  </div>;
}

export default function SpectatorCall({ matchId }: { matchId: string }) {
  const { t } = useTranslation();
  const [state, setState] = useState<BroadcastState | null>(null);
  const [watching, setWatching] = useState<string | null>(null);
  const [clientId] = useState(() => globalThis.crypto?.randomUUID?.());
  useEffect(() => {
    if (!clientId || typeof RTCPeerConnection === 'undefined') return;
    let active = true;
    let inFlight = false;
    const read = async () => {
      if (inFlight) return;
      inFlight = true;
      try {
        const updated = await watchCall(matchId);
        if (active) {
          setState(updated);
          setWatching(previous => previous === updated?.epoch ? previous : null);
        }
      } catch {
        if (active) { setState(null); setWatching(null); }
      } finally { inFlight = false; }
    };
    void read();
    const timer = setInterval(() => void read(), 3500);
    return () => { active = false; clearInterval(timer); };
  }, [matchId, clientId]);
  if (!state || !clientId) return null;
  const open = watching === state.epoch;
  return <section className="wd-call ph-no-capture" aria-label={t('spectator.sectionAria')}>
    <button className="wd-call-toggle" type="button" aria-expanded={open} onClick={() => setWatching(open ? null : state.epoch)}>
      <Radio size={16} aria-hidden="true" /><span>{open ? t('spectator.stopWatching') : t('spectator.watch')}</span>
    </button>
    {open && <div className="wd-call-panel wd-broadcast-panel">
      {state.sources.map(source => <PlayerFeed key={source.id} source={source} matchId={matchId} epoch={state.epoch} clientId={clientId} />)}
      {!state.sources.length && <p role="status">{t('spectator.allOff')}</p>}
    </div>}
  </section>;
}
