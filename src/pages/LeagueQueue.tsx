import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import CompetitiveQueue from '../components/CompetitiveQueue.js';
import { PageShell } from '../components/ui/index.js';
import { competitive, competitiveError, localDate, type WisdomSeason } from '../services/competitiveService.js';

export default function LeagueQueue() {
  const { polygonWallet, connectPolygonWallet } = useAuth();
  const [season, setSeason] = useState<WisdomSeason | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let live = true;
    void competitive.league()
      .then((league) => {
        if (live) setSeason(league.seasons.find(s => s.status === 'active' && s.fundingStatus === 'finalized') ?? league.seasons.find(s => s.status === 'active' && s.budgetAtomic === '0') ?? null);
      })
      .catch((e) => {
        if (live) setError(competitiveError(e));
      });
    return () => { live = false; };
  }, []);

  return (
    <PageShell contentClassName="max-w-3xl space-y-6">
      <Link to="/" className="text-cyan-200">
        ← Modos de jogo
      </Link>
      <h1 className="text-4xl font-bold">Ranked</h1>
      <p>
        Escolhe em segredo três criaturas NFT da tua carteira verificada. Cada criatura só aparece numa equipa. Cada turno dura 45 segundos e o resultado conta para o Elo.
      </p>
      {season ? (
        <p>
          <strong>{season.name}</strong> · termina {localDate(season.endsAt)}
        </p>
      ) : (
        <p>A aguardar a abertura da temporada.</p>
      )}
      {error ? <p role="alert" className="text-red-200">{error}</p> : null}
      {!polygonWallet && <button className="wd-button" onClick={() => void connectPolygonWallet().catch(e => setError(competitiveError(e)))}>Associar carteira Polygon</button>}
      <CompetitiveQueue group={season ? { seasonId: season.id } : null} />
      <p className="text-sm text-slate-300">
        Só duas partidas contra o mesmo adversário contam em 24 horas.{' '}
        <Link className="text-cyan-200 underline" to="/duels">
          Criar um encontro casual
        </Link>
        .
      </p>
      <Link className="text-cyan-200 underline" to="/standings">
        Ver classificação e critérios dos prémios
      </Link>
    </PageShell>
  );
}
