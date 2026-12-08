import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  bundleBudgets,
  evaluateBundleMeasurements,
  findForbiddenInitialJavaScript,
  type BundleMeasurements,
} from '../../scripts/bundle-budget-policy.mjs';

const rootFile = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');

const withinBudget: BundleMeasurements = {
  initialJavaScriptGzipBytes: 134 * 1024,
  largestJavaScriptChunkGzipBytes: 80 * 1024,
  initialCssGzipBytes: 20 * 1024,
  initialJavaScriptFiles: 1,
  initialCssFiles: 1,
};

describe('bundle budget', () => {
  it('keeps an explicit initial-load baseline', () => {
    expect(bundleBudgets).toEqual({
      // Raised for the i18n runtime: see the rationale in bundle-budget-policy.mjs.
      // Phase 3 step 30a raised 134 → 140 KiB for the remaining extraction catalog growth.
      // Phase 3 step 30b raised 140 → 150 KiB for the lesson prose (measured 141.51 KiB).
      // Phase 3 step 32c raised 150 → 155 KiB for the five large competitive-tree pages
      // (measured 151.40 KiB).
      // Phase 5 re-tightened 155 → 154 KiB: measured 153.15 KiB at the final gate.
      // Engine i18n migration raised 154 → 156 KiB: measured 154.05 KiB after adding
      // the structured engine-message catalog sections (engine.error/pending/cue.*).
      // Match-log localization raised 156 → 157 KiB: measured 156.10 KiB after adding
      // the engine.log.* catalog section (93 IDs × 4 locales) and the structured log
      // renderer replacing the English regex rewrites.
      initialJavaScriptGzipBytes: 157 * 1024,
      largestJavaScriptChunkGzipBytes: 80 * 1024,
      // Raised from 20 KiB in Phase 1 for the language selector styles (measured 20.09 KiB).
      // Phase 5 re-tightened 20.5 → 20.25 KiB (measured 20.09 KiB at the final gate).
      initialCssGzipBytes: 20.25 * 1024,
    });
    expect(evaluateBundleMeasurements(withinBudget)).toEqual([]);
  });

  it('keeps auth, wallet, and blockchain SDK chunks out of the initial path', () => {
    expect(findForbiddenInitialJavaScript([
      '/assets/index-abc.js',
      '/assets/vendor-react-def.js',
    ])).toEqual([]);
    expect(findForbiddenInitialJavaScript([
      '/assets/vendor-supabase-one.js',
      '/assets/vendor-web3-two.js',
      '/assets/mythicalClient-three.js',
    ])).toEqual([
      '/assets/vendor-supabase-one.js',
      '/assets/vendor-web3-two.js',
      '/assets/mythicalClient-three.js',
    ]);
  });

  it('rejects regressions and missing entry assets', () => {
    expect(evaluateBundleMeasurements({
      ...withinBudget,
      initialJavaScriptGzipBytes: bundleBudgets.initialJavaScriptGzipBytes + 1,
      largestJavaScriptChunkGzipBytes: bundleBudgets.largestJavaScriptChunkGzipBytes + 1,
      initialCssGzipBytes: bundleBudgets.initialCssGzipBytes + 1,
      initialJavaScriptFiles: 0,
      initialCssFiles: 0,
    })).toEqual(expect.arrayContaining([
      expect.objectContaining({ metric: 'initial_javascript_gzip' }),
      expect.objectContaining({ metric: 'largest_javascript_chunk_gzip' }),
      expect.objectContaining({ metric: 'initial_css_gzip' }),
      expect.objectContaining({ metric: 'initial_javascript_files' }),
      expect.objectContaining({ metric: 'initial_css_files' }),
    ]));
  });

  it('runs immediately after the production build in CI', () => {
    const packageJson = JSON.parse(rootFile('package.json'));
    const workflow = rootFile('.github/workflows/ci.yml');
    const buildPosition = workflow.indexOf('run: npm run build');
    const budgetPosition = workflow.indexOf('run: npm run verify:bundle-budget');
    const artifactPosition = workflow.indexOf('run: npm run verify:public-artifact');

    expect(packageJson.scripts['verify:bundle-budget']).toBe(
      'node scripts/verify-bundle-budget.mjs',
    );
    expect(budgetPosition).toBeGreaterThan(buildPosition);
    expect(artifactPosition).toBeGreaterThan(budgetPosition);
  });
});
