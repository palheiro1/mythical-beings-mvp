import { Link } from 'react-router-dom';
import { PageShell, Panel } from '../components/ui/index.js';
import { CASUAL_DUELS_ENABLED, WEEKLY_CHALLENGE_ENABLED } from '../config/release.js';
const entries = [
  ...(CASUAL_DUELS_ENABLED ? [['/duels/public', 'Free play', 'Choose three creatures in secret from your own offer. Play with the full catalogue.']] : []),
  ['/league', 'Ranked', 'Play with creatures from your NFT collection and earn seasonal Elo.'],
  ['/hardcore', 'Hardcore', 'One of the defeated player’s three creatures goes to the winner.'],
  ['/standings', 'Elo leaderboard', 'See ratings and results for the current season.'],
  ...(WEEKLY_CHALLENGE_ENABLED ? [['/challenge', 'Weekly Challenge', 'Find a duel and see the standings for each edition.']] : []),
  ['/watch', 'Watch live', 'Follow the board and turns of a duel in progress.'],
  ['/bot-selection', 'Practice', 'Learn the rules and try a team against the bot.'],
];
export default function CompetitiveHub() {
  return (
    <PageShell contentClassName="space-y-6">
      <h1 className="font-display text-4xl">Wisdom Duel</h1>
      <p className="text-slate-300">Escolhe como queres jogar.</p>
      <div className="grid gap-5 sm:grid-cols-2">
        {entries.map(([to, title, description]) => (
          <Link
            key={to}
            to={to}
            style={{ textDecoration: 'none', color: 'inherit' }}
            className="rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-300"
          >
            <Panel className="h-full space-y-3 p-7">
              <h2 className="text-2xl font-bold text-amber-200">{title}</h2>
              <p>{description}</p>
            </Panel>
          </Link>
        ))}
      </div>
      <p>
        <Link className="text-cyan-200 underline" to="/duels">
          Encontro casual por convite
        </Link>{' '}
        · Sem Elo ou aposta.
      </p>
    </PageShell>
  );
}
