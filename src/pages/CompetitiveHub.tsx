import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { PageShell, Panel } from '../components/ui/index.js';
import { CASUAL_DUELS_ENABLED, WEEKLY_CHALLENGE_ENABLED } from '../config/release.js';

type HubMode = 'casual' | 'league' | 'hardcore' | 'standings' | 'weekly' | 'watch' | 'practice';
const entries: ReadonlyArray<readonly [to: string, mode: HubMode]> = [
  ...(CASUAL_DUELS_ENABLED ? [['/duels/public', 'casual'] as const] : []),
  ['/league', 'league'] as const,
  ['/hardcore', 'hardcore'] as const,
  ['/standings', 'standings'] as const,
  ...(WEEKLY_CHALLENGE_ENABLED ? [['/challenge', 'weekly'] as const] : []),
  ['/watch', 'watch'] as const,
  ['/bot-selection', 'practice'] as const,
];

export default function CompetitiveHub() {
  const { t } = useTranslation();
  return (
    <PageShell contentClassName="space-y-6">
      <h1 className="font-display text-4xl">Wisdom Duel</h1>
      <p className="text-slate-300">{t('hub.tagline')}</p>
      <div className="grid gap-5 sm:grid-cols-2">
        {entries.map(([to, mode]) => (
          <Link
            key={to}
            to={to}
            style={{ textDecoration: 'none', color: 'inherit' }}
            className="rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-300"
          >
            <Panel className="h-full space-y-3 p-7">
              <h2 className="text-2xl font-bold text-amber-200">{t(`hub.modes.${mode}`)}</h2>
              <p>{t(`hub.modes.${mode}Desc`)}</p>
            </Panel>
          </Link>
        ))}
      </div>
      <p>
        <Link className="text-cyan-200 underline" to="/duels">
          {t('hub.inviteLine')}
        </Link>{' '}
        · {t('hub.noElo')}
      </p>
    </PageShell>
  );
}
