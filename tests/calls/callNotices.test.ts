import { describe, expect, it } from 'vitest';
import { i18n } from '../../src/i18n/i18n.js';
import { LOCALES } from '../../src/i18n/locales/index.js';
import type { CallNotice } from '../../src/calls/useInvitationCall.js';
import type { TFunction } from 'i18next';

const NOTICES: CallNotice[] = [
  'callTimedOut',
  'invitationEnded',
  'joinFailed',
  'confirmFailed',
  'declineFailed',
  'broadcastDisconnected',
  'cameraUnavailable',
  'microphoneUnavailable',
  'connectionLost',
  'connectFailed',
  'serviceUnavailable',
  'relayRenewFailed',
  'relayConnectFailed',
  'peerLeft',
];

// Catalog contract: every call notice resolves to a translated message in all locales.
describe('call notice catalog contract', () => {
  it('maps every call notice to a translated catalog message', async () => {
    const t = i18n.t.bind(i18n) as TFunction;
    for (const locale of LOCALES) {
      await i18n.changeLanguage(locale.code);
      for (const notice of NOTICES) {
        const message = t(`call.${notice}`);
        expect(message, `${locale.code}: ${notice}`).toBeTruthy();
        expect(message, `${locale.code}: ${notice}`).not.toBe(`call.${notice}`);
      }
    }
    await i18n.changeLanguage('en');
  });
});
