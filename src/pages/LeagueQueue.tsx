import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../hooks/useAuth.js';
import CompetitiveQueue from '../components/CompetitiveQueue.js';
import { PageShell } from '../components/ui/index.js';
import { competitive, competitiveErrorCode, competitiveErrorKey, localDate, type CompetitiveErrorCode, type WisdomSeason } from '../services/competitiveService.js';

export default function LeagueQueue() {
  const { t } = useTranslation();
  const { polygonWallet, connectPolygonWallet } = useAuth();
  const [season, setSeason] = useState<WisdomSeason | null>(null);
  const [error, setError] = useState<CompetitiveErrorCode | ''>('');

  useEffect(() => {
    let live = true;
    void competitive.league()
      .then((league) => {
        if (live) setSeason(league.seasons.find(s => s.status === 'active' && s.fundingStatus === 'finalized') ?? league.seasons.find(s => s.status === 'active' && s.budgetAtomic === '0') ?? null);
      })
      .catch((e) => {
        if (live) setError(competitiveErrorCode(e));
      });
    return () => { live = false; };
  }, []);

  return (
    <PageShell contentClassName="max-w-3xl space-y-6">
      <Link to="/" className="text-cyan-200">
        {t('league.back')}
      </Link>
      <h1 className="text-4xl font-bold">{t('league.title')}</h1>
      <p>
        {t('league.intro')}
      </p>
      {season ? (
        <p>
          <strong>{season.name}</strong> · {t('league.ends', { date: localDate(season.endsAt) })}
        </p>
      ) : (
        <p>{t('league.seasonPending')}</p>
      )}
      {error ? <p role="alert" className="text-red-200">{t(competitiveErrorKey(error))}</p> : null}
      {!polygonWallet && <button className="wd-button" onClick={() => void connectPolygonWallet().catch(e => setError(competitiveErrorCode(e)))}>{t('league.linkWallet')}</button>}
      <CompetitiveQueue group={season ? { seasonId: season.id } : null} />
      <p className="text-sm text-slate-300">
        {t('league.limitNote')}{' '}
        <Link className="text-cyan-200 underline" to="/duels">
          {t('league.createCasual')}
        </Link>
        .
      </p>
      <Link className="text-cyan-200 underline" to="/standings">
        {t('league.standingsLink')}
      </Link>
    </PageShell>
  );
}
