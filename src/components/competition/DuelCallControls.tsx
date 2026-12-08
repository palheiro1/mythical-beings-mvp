import { useEffect, useRef, useState } from 'react';
import { Phone } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { CallView, InvitationCall } from '../../calls/useInvitationCall.js';
import './duelCall.css';

export default function DuelCallControls({ model, view }: { model: InvitationCall; view: CallView }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [showVideo, setShowVideo] = useState(true);
  const [needsPlay, setNeedsPlay] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const { grant, phase, stream } = view;
  useEffect(() => {
    const element = audio.current;
    if (!element) return;
    let live = true;
    element.srcObject = stream;
    setNeedsPlay(false);
    if (stream) void element.play().catch(() => { if (live) setNeedsPlay(true); });
    return () => { live = false; element.srcObject = null; };
  }, [stream]);
  useEffect(() => {
    const element = video.current;
    if (!element) return;
    element.srcObject = stream;
    return () => { element.srcObject = null; };
  }, [stream, showVideo, view.remoteDevices.video]);
  if (!grant) return null;
  const publicCall = grant.audience === 'signed-in-spectators';
  const title = phase === 'connected' ? (publicCall ? t('call.ui.liveForSpectators') : t('call.ui.inCall')) : phase === 'connecting' ? t('call.ui.connecting') : phase === 'waiting' ? t('call.ui.calling')
    : grant.peer && !grant.otherTab ? (publicCall ? t('call.ui.broadcastInvitation') : t('call.ui.callInvitation')) : t('call.ui.voiceVideo');
  return <section className="wd-call ph-no-capture" aria-label={publicCall ? t('call.ui.publicBroadcastAria') : t('call.ui.privateCallAria')}>
    <audio autoPlay ref={audio} />
    {showVideo && view.remoteDevices.video && <video aria-label={t('call.ui.opponentCamera')} muted autoPlay playsInline ref={video} />}
    <button type="button" className="wd-call-toggle" data-incoming={phase === 'idle' && grant.peer && !grant.otherTab} aria-expanded={open} onClick={() => setOpen(value => !value)}>
      <Phone size={15} aria-hidden="true" /><span>{title}</span>
    </button>
    {needsPlay && <button type="button" onClick={() => void audio.current?.play().then(() => setNeedsPlay(false)).catch(() => {})}>{t('call.ui.playSound')}</button>}
    {open && <div className="wd-call-panel" onKeyDown={event => { if (event.key === 'Escape') setOpen(false); }}>
      <strong>{publicCall ? t('call.ui.publicRoomBroadcast') : t('call.ui.privateCall')}</strong>
      {publicCall && <p>{t('call.ui.publicNotice')}</p>}
      <p role="status">{grant.otherTab ? t('call.ui.anotherTab') : phase === 'waiting' ? t('call.ui.waitingAccept')
        : phase === 'connecting' ? t('call.ui.connectingPrivate') : phase === 'connected'
          ? (view.remoteDevices.audio ? t('call.ui.microphoneOn') : t('call.ui.microphoneOff'))
          : grant.peer ? t('call.ui.invitedYou') : t('call.ui.bothAccept')}</p>
      <label><input type="checkbox" checked={view.choices.audio} onChange={event => model.choose('audio', event.target.checked)} /> {t('call.ui.microphone')}</label>
      <label><input type="checkbox" checked={view.choices.video} onChange={event => model.choose('video', event.target.checked)} /> {t('call.ui.camera')}</label>
      {view.remoteDevices.video && <label><input type="checkbox" checked={showVideo} onChange={event => setShowVideo(event.target.checked)} /> {t('call.ui.showOpponentVideo')}</label>}
      {view.notice && <p role="status">{t(`call.${view.notice}`)}</p>}
      <div className="wd-call-actions">
        {phase === 'idle' && !grant.otherTab && <button type="button" onClick={model.accept}>{publicCall ? (grant.peer ? t('call.ui.acceptBroadcast') : t('call.ui.inviteToBroadcast')) : (grant.peer ? t('call.ui.acceptCall') : t('call.ui.inviteToCall'))}</button>}
        {phase === 'idle' && grant.peer && !grant.otherTab && <button type="button" onClick={model.decline}>{t('call.ui.decline')}</button>}
        {phase !== 'idle' && <button type="button" onClick={() => model.leave()}>{phase === 'waiting' ? t('call.ui.cancelInvitation') : publicCall ? t('call.ui.endBroadcast') : t('call.ui.leaveCall')}</button>}
        <button type="button" onClick={() => setOpen(false)}>{t('call.ui.closeControls')}</button>
      </div>
    </div>}
  </section>;
}
