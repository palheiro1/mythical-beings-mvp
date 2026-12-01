import { mediaRequest, type BroadcastAddress } from '../services/invitationCall.js';

type Negotiation = { connectionId: string; description: RTCSessionDescriptionInit; iceServers?: RTCIceServer[] };

async function gather(pc: RTCPeerConnection): Promise<string> {
  if (pc.iceGatheringState !== 'complete') {
    await new Promise<void>(resolve => {
      const finish = () => { clearTimeout(timer); pc.removeEventListener('icegatheringstatechange', changed); resolve(); };
      const changed = () => { if (pc.iceGatheringState === 'complete' || pc.signalingState === 'closed') finish(); };
      const timer = setTimeout(finish, 5500);
      pc.addEventListener('icegatheringstatechange', changed);
      changed();
    });
  }
  if (pc.signalingState === 'closed' || !pc.localDescription?.sdp) throw new Error('Media connection closed');
  return pc.localDescription.sdp;
}

export class BroadcastConnection {
  private pc?: RTCPeerConnection;
  private id?: string;
  private closed = false;
  private timer?: ReturnType<typeof setInterval>;
  private starting?: ReturnType<typeof setTimeout>;
  private renewing = false;

  constructor(private address: BroadcastAddress, private failed: () => void) {}

  private peer(iceServers: RTCIceServer[]) {
    if (this.closed) throw new Error('Media connection closed');
    const pc = this.pc = new RTCPeerConnection({ iceServers, iceTransportPolicy: 'relay', bundlePolicy: 'max-bundle' });
    this.starting = setTimeout(() => this.fail(), 35000);
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') clearTimeout(this.starting);
      if (pc.connectionState === 'failed') this.fail();
    };
    return pc;
  }

  private accept(id: string) {
    if (this.closed) {
      void mediaRequest(this.address, 'close', { connectionId: id }).catch(() => {});
      throw new Error('Media connection closed');
    }
    this.id = id;
    this.timer = setInterval(() => {
      if (this.renewing) return;
      this.renewing = true;
      void mediaRequest(this.address, 'renew', { connectionId: id }).catch(() => this.fail()).finally(() => { this.renewing = false; });
    }, 10000);
  }

  async publish(tracks: MediaStreamTrack[], ice: RTCIceServer[]) {
    try {
      const pc = this.peer(ice);
      for (const track of tracks) pc.addTransceiver(track, { direction: 'sendonly' });
      await pc.setLocalDescription(await pc.createOffer());
      const sdp = await gather(pc);
      const res = await mediaRequest<Negotiation>(this.address, 'publish', { sdp });
      this.accept(res.connectionId);
      await pc.setRemoteDescription(res.description);
    } catch { this.fail(); }
  }

  async receive(sourceId: string, received: (stream: MediaStream) => void) {
    try {
      const res = await mediaRequest<Negotiation>(this.address, 'receive', { sourceId });
      this.accept(res.connectionId);
      const pc = this.peer(res.iceServers ?? []);
      const stream = new MediaStream();
      pc.ontrack = ({ track }) => { stream.addTrack(track); if (!this.closed) received(stream); };
      await pc.setRemoteDescription(res.description);
      for (const slot of pc.getTransceivers()) slot.direction = 'recvonly';
      await pc.setLocalDescription(await pc.createAnswer());
      const sdp = await gather(pc);
      if (!this.closed) await mediaRequest(this.address, 'answer', { connectionId: res.connectionId, sdp });
    } catch { this.fail(); }
  }

  private fail() {
    if (this.closed) return;
    this.close();
    this.failed();
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    clearTimeout(this.starting);
    clearInterval(this.timer);
    if (this.pc) {
      this.pc.ontrack = null;
      this.pc.onconnectionstatechange = null;
      this.pc.close();
    }
    if (this.id) void mediaRequest(this.address, 'close', { connectionId: this.id }).catch(() => {});
  }
}

export class BroadcastPublisher {
  private media?: BroadcastConnection;
  private tracks: MediaStreamTrack[] = [];
  private queue = Promise.resolve();
  private revision = 0;
  constructor(private address: BroadcastAddress, private failed: () => void) {}
  update(tracks: MediaStreamTrack[], ice: RTCIceServer[]) {
    if (tracks.length === this.tracks.length && tracks.every(t => this.tracks.includes(t))) return;
    const revision = ++this.revision;
    this.media?.close();
    this.tracks = tracks;
    if (tracks.length) {
      this.queue = this.queue.then(async () => {
        if (revision !== this.revision) return;
        this.media = new BroadcastConnection(this.address, this.failed);
        await this.media.publish(tracks, ice);
      });
    }
  }
  close() { this.revision++; this.media?.close(); this.tracks = []; }
}
