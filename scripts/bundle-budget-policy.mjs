export const bundleBudgets = {
  // Raised from 110 KiB for the i18n scaffolding. Every rendered string goes through
  // `t()`, so the i18next 27 + react-i18next 18 runtime cannot be lazy-loaded out of the
  // first paint. Measured initial JS (entry + modulepreload, gzip):
  //   107.30 KiB before i18n (commit 0001622) → ~127.8 KiB after. The runtime alone is
  //   ~18.8 KiB (attributable as `vendor-i18n` when the manual chunk split is enabled,
  //   otherwise part of the anonymous `vendor` chunk); the rest is the English catalog
  //   and the bootstrap wiring.
  // This is an explicit, documented budget increase, not a silent overflow: the headroom
  // above each measurement covers the English source catalog growth of the remaining
  // extraction phases. Re-measure at Phase 5 and tighten this back toward the
  // real size instead of leaving headroom permanently loose.
  // Phase 3 step 30a raised 134 → 140 KiB: measured 134.10 KiB after extracting the
  // training arena surface (BotGame status/dialogs + shared DuelBoard/DuelTrays/
  // TrainingCard/PlayCardFace strings). Every remaining Phase 3 step (30b lesson prose,
  // 31 game table, 32 competitive tree) and Phase 4 engine-text map adds English source
  // strings to the statically bundled en catalog; the measured per-leg growth so far is
  // ~1.6–1.7 KiB gzip per extraction leg, so ~140 KiB covers the remaining steps.
  // Phase 3 step 30b raised 140 → 150 KiB: measured 141.51 KiB after extracting the
  // lesson prose (TrainingSelection, TrainingIntro + figures, TrainingCoach, TrainingTutorial;
  // the `lesson.*` section is the largest catalog addition so far at ~+7.4 KiB gzip —
  // rich full-sentence keys for the guided lesson). Remaining growth: steps 31–32 are
  // short UI labels (measured 1.6–1.8 KiB per extraction leg in 29/30a) and Phase 4 adds
  // cardNames/cardText catalogs, so 150 KiB covers the plan with headroom instead of
  // per-leg churn. Re-measure and tighten at Phase 5.
  // Phase 3 step 32c raised 150 → 155 KiB: measured 151.40 KiB after extracting the five
  // large competitive-tree pages (WaitingScreen, GameInitializing, CompetitiveMatch,
  // NFTSelectionSimplified, LeagueAdmin; the LeagueAdmin operational console alone adds
  // ~60 keys). Remaining growth: GameScreen's remaining literals, step 33 smoke test, and
  // the Phase 4 cardNames/cardText catalogs, so 155 KiB covers the plan with headroom.
  // Re-measure and tighten at Phase 5.
  // Phase 5 re-tighten 155 → 154 KiB: measured 153.15 KiB at the final gate (leg 13,
  // Phase 5 complete). All extraction phases are done, so the accumulated headroom
  // shrinks to 0.85 KiB above the measurement; future growth needs a new documented
  // raise, mirroring the Phase 0 precedent.
  // Engine i18n migration raised 154 → 156 KiB: measured 154.05 KiB after adding the
  // structured engine-message catalog sections (`engine.error.*`, `engine.pending.*`,
  // `engine.cue.*`) to the four locale catalogs — the app's replacement for matching
  // English engine strings (see `src/i18n/engineText.ts`).
  // Match-log localization raised 156 → 157 KiB: measured 156.10 KiB after adding the
  // `engine.log.*` catalog section (93 IDs in all four locales) plus the structured
  // log renderer replacing the English regex rewrites (see `src/utils/gameHistory.ts`).
  initialJavaScriptGzipBytes: 157 * 1024,
  largestJavaScriptChunkGzipBytes: 80 * 1024,
  // Raised from 20 KiB for the Phase 1 language selector. The shared `LanguageMenu`
  // (cog-wheel dialog + NavBar dropdown) and its radio/select styles are legitimately
  // required i18n UI and cannot be code-split out of the global stylesheet.
  // Measured: 20.09 KiB after Phase 1 (was ~20.00 KiB before). Re-tighten at Phase 5.
  // Phase 5 re-tighten 20.5 → 20.25 KiB: measured 20.09 KiB at the final gate; a small
  // buffer remains for ordinary style churn, larger growth needs a documented raise.
  initialCssGzipBytes: 20.25 * 1024,
};

const forbiddenInitialJavaScriptMarkers = [
  'mythicalClient-',
  'playHubAuthService-',
  'playHubWalletService-',
  'vendor-crypto-',
  'vendor-mythical-',
  'vendor-supabase-',
  'vendor-web3-',
  'vendor-analytics-',
];

export const findForbiddenInitialJavaScript = (paths) => paths.filter((path) => (
  forbiddenInitialJavaScriptMarkers.some((marker) => path.includes(marker))
));

export const evaluateBundleMeasurements = (measurements, budgets = bundleBudgets) => {
  const findings = [];
  const checks = [
    ['initial_javascript_gzip', measurements.initialJavaScriptGzipBytes, budgets.initialJavaScriptGzipBytes],
    ['largest_javascript_chunk_gzip', measurements.largestJavaScriptChunkGzipBytes, budgets.largestJavaScriptChunkGzipBytes],
    ['initial_css_gzip', measurements.initialCssGzipBytes, budgets.initialCssGzipBytes],
  ];

  for (const [metric, actual, expected] of checks) {
    if (!Number.isFinite(actual) || actual < 0 || actual > expected) {
      findings.push({ metric, actual, expected });
    }
  }

  if (!Number.isInteger(measurements.initialJavaScriptFiles) || measurements.initialJavaScriptFiles < 1) {
    findings.push({ metric: 'initial_javascript_files', actual: measurements.initialJavaScriptFiles, expected: 1 });
  }
  if (!Number.isInteger(measurements.initialCssFiles) || measurements.initialCssFiles < 1) {
    findings.push({ metric: 'initial_css_files', actual: measurements.initialCssFiles, expected: 1 });
  }

  return findings;
};
