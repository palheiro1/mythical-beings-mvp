const pvpFlag = String(import.meta.env.VITE_ENABLE_PVP ?? '').trim().toLowerCase();

export const PVP_ENABLED = pvpFlag === 'true';
export const CASUAL_DUELS_ENABLED = PVP_ENABLED || import.meta.env.VITE_ENABLE_CASUAL_DUELS === 'true';
export const WEEKLY_CHALLENGE_ENABLED = import.meta.env.VITE_ENABLE_WEEKLY_CHALLENGE === 'true';
export const TRAINING_PREVIEW_ENABLED = !PVP_ENABLED;

export const PVP_DISABLED_CODE = 'multiplayer_disabled';
/** Catalog key for the user-facing notice; translate with `t(PVP_DISABLED_KEY)` at the UI boundary. */
export const PVP_DISABLED_KEY = 'release.pvpDisabled';
/** The Error message itself is a developer-facing diagnostic (the plan keeps it English). */
const PVP_DISABLED_DIAGNOSTIC = 'Wisdom Duel multiplayer is disabled while the Training Preview is active.';

export class PvpDisabledError extends Error {
  readonly code = PVP_DISABLED_CODE;

  constructor() {
    super(PVP_DISABLED_DIAGNOSTIC);
    this.name = 'PvpDisabledError';
  }
}

export function assertPvpEnabled(): void {
  if (!PVP_ENABLED) {
    throw new PvpDisabledError();
  }
}

/** Catalog key for the preview badge; translate with `t(TRAINING_PREVIEW_KEY)` at the UI boundary. */
export const TRAINING_PREVIEW_KEY = 'release.trainingPreview';
/** Catalog key for the championship notice; translate with `t(CHAMPIONSHIP_KEY)` at the UI boundary. */
export const CHAMPIONSHIP_KEY = 'release.championship';
