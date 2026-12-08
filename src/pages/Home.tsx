import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { LogIn, Mail, ShieldCheck, WalletCards } from 'lucide-react';
import TrainingLanding from '../components/training/TrainingLanding.js';
import { useAuth } from '../hooks/useAuth.js';
import { ArenaButton, Input, PageShell, Panel } from '../components/ui/index.js';
import { CASUAL_DUELS_ENABLED, TRAINING_PREVIEW_ENABLED } from '../config/release.js';
import { duelSignInIntent, signedInDuelPath } from '../game/duelInvitation.js';

function formatCooldown(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  if (minutes === 0) {
    return `${seconds}s`;
  }

  return remainingSeconds === 0 ? `${minutes}m` : `${minutes}m ${remainingSeconds}s`;
}

const Home: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const duelIntent = CASUAL_DUELS_ENABLED && duelSignInIntent(location.search);
  const {
    user,
    profile,
    polygonWallet,
    loading,
    error,
    magicLinkSentTo,
    magicLinkCooldownUntil,
    signInWithGoogle,
    signInWithPlayHubEmail,
    connectPolygonWallet,
  } = useAuth();
  const [email, setEmail] = useState('');
  const [authMode, setAuthMode] = useState<'google' | 'email' | 'polygon' | null>(null);
  const [authError, setAuthError] = useState<string | null>(error);
  const [showSignInOptions, setShowSignInOptions] = useState(location.hash === '#account');
  useEffect(() => { if (location.hash === '#account') setShowSignInOptions(true); }, [location.hash]);
  const [showEmailFallback, setShowEmailFallback] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const authLoading = authMode !== null;
  const magicLinkCooldownSeconds = magicLinkCooldownUntil
    ? Math.max(0, Math.ceil((magicLinkCooldownUntil - now) / 1000))
    : 0;
  const magicLinkCoolingDown = magicLinkCooldownSeconds > 0;

  useEffect(() => {
    if (!loading && user && !user.isGuest) {
      const duelPath = CASUAL_DUELS_ENABLED && signedInDuelPath(location.search);
      if (duelPath) navigate(duelPath, { replace: true });
      else if (!TRAINING_PREVIEW_ENABLED) navigate('/competition');
    }
    if (error) {
      setAuthError(error);
    }
  }, [user, loading, navigate, error, location.search]);

  useEffect(() => {
    if (!magicLinkCooldownUntil) return;

    setNow(Date.now());
    const intervalId = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(intervalId);
  }, [magicLinkCooldownUntil]);

  const handleGoogleLogin = async () => {
    if (authLoading) return;

    setAuthMode('google');
    setAuthError(null);

    try {
      await signInWithGoogle();
    } catch (error: any) {
      setAuthError(error.message || t('home.googleError'));
      setAuthMode(null);
    }
  };

  const handleEmailLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (authLoading || magicLinkCoolingDown) return;

    setAuthMode('email');
    setAuthError(null);

    try {
      await signInWithPlayHubEmail(email);
    } catch (error: any) {
      setAuthError(error.message || t('home.emailLinkError'));
    } finally {
      setAuthMode(null);
    }
  };

  const handleConnectPolygon = async () => {
    setAuthMode('polygon');
    setAuthError(null);

    try {
      await connectPolygonWallet();
    } catch (error: any) {
      setAuthError(error.message || t('home.walletError'));
    } finally {
      setAuthMode(null);
    }
  };

  const accountPanel = (
<div className="mt-5 space-y-4">
              {!user || user.isGuest ? (
                <div className="border-t border-white/10 pt-4">
                  {!duelIntent && <button
                    type="button"
                    onClick={() => setShowSignInOptions((visible) => !visible)}
                    className="min-h-11 rounded-lg px-3 text-sm font-bold uppercase tracking-normal text-cyan-200 transition hover:bg-white/[0.05] hover:text-cyan-100"
                    aria-expanded={showSignInOptions}
                  >
                    {showSignInOptions ? t('home.hideSignIn') : t('home.optionalSignIn')}
                  </button>}

                  {(duelIntent || showSignInOptions) && (
                    <div className="mt-4 space-y-4">
                      <ArenaButton
                        type="button"
                        onClick={handleGoogleLogin}
                        loading={authMode === 'google'}
                        disabled={authLoading || loading}
                        variant="ghost"
                        size="lg"
                        icon={<LogIn className="h-5 w-5" aria-hidden />}
                        fullWidth
                      >
                        {authMode === 'google' ? t('home.redirecting') : loading ? t('home.checkingSession') : t('home.continueWithGoogle')}
                      </ArenaButton>

                      <button
                        type="button"
                        onClick={() => setShowEmailFallback((visible) => !visible)}
                        className="min-h-11 rounded-lg px-3 text-sm font-bold uppercase tracking-normal text-slate-300 transition hover:bg-white/[0.05] hover:text-cyan-100"
                        aria-expanded={showEmailFallback}
                      >
                        {showEmailFallback ? t('home.hideEmailLink') : t('home.useEmailLink')}
                      </button>

                      {showEmailFallback && (
                        <form onSubmit={handleEmailLogin} className="space-y-4">
                          <label htmlFor="playhub-email-preview" className="sr-only">{t('home.playHubEmail')}</label>
                          <Input
                            id="playhub-email-preview"
                            type="email"
                            value={email}
                            onChange={(event) => setEmail(event.target.value)}
                            placeholder="player@example.com"
                            autoComplete="email"
                            required
                          />
                          <ArenaButton
                            type="submit"
                            loading={authMode === 'email'}
                            disabled={authLoading || magicLinkCoolingDown || loading}
                            variant="ghost"
                            size="lg"
                            icon={<Mail className="h-5 w-5" aria-hidden />}
                            fullWidth
                          >
                            {authMode === 'email'
                              ? t('home.sending')
                              : magicLinkCoolingDown
                                ? t('home.resendIn', { time: formatCooldown(magicLinkCooldownSeconds) })
                                : magicLinkSentTo
                                  ? t('home.resendLink')
                                  : t('home.sendEmailLink')}
                          </ArenaButton>
                        </form>
                      )}

                      {magicLinkSentTo && showEmailFallback && (
                        <div className="rounded-xl border border-emerald-300/30 bg-emerald-500/10 p-4 text-sm text-emerald-100" aria-live="polite">
                          {t('home.loginLinkSent', { email: magicLinkSentTo })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-xl border border-emerald-300/25 bg-emerald-500/10 p-4 text-sm text-emerald-100">
                  {t('home.signedInAs', { name: profile?.display_name || profile?.username || user.email || t('nav.player') })} {polygonWallet ? t('home.walletLinked') : t('home.noWalletNeeded')}
                </div>
              )}

              {!duelIntent && <div className="flex items-center justify-center gap-2 text-sm text-slate-400">
                <ShieldCheck className="h-4 w-4 text-cyan-200" aria-hidden />
                <span>{t('home.soloNoRankings')}</span>
              </div>}

              {authError && (duelIntent || showSignInOptions) && (
                <div className="rounded-xl border border-red-300/35 bg-red-500/10 p-4 text-sm text-red-100" role="alert">
                  {authError}
                </div>
              )}
            </div>
  );

  if (duelIntent) return (
    <PageShell contentClassName="max-w-xl">
      <Panel id="account" className="space-y-2 p-6">
        <h1 className="text-3xl font-bold">{duelIntent === 'public' ? t('home.publicDuelTitle') : duelIntent === 'new' ? t('home.newDuelTitle') : t('home.joinDuelTitle')}</h1>
        <p>{t('home.duelIntentLead')}</p>
        {accountPanel}
      </Panel>
    </PageShell>
  );
  if (TRAINING_PREVIEW_ENABLED) return <TrainingLanding>{accountPanel}</TrainingLanding>;

  return (
    <div className="arena-page flex min-h-[calc(100dvh-var(--navbar-height))] items-center justify-center p-6 text-white">
      <Panel className="w-full max-w-2xl p-8 text-center">
        <h1 className="font-display text-4xl">{t('home.welcomeTitle')}</h1>
        <p className="mt-4 text-slate-300">{t('home.welcomeLead')}</p>
          {!TRAINING_PREVIEW_ENABLED && (!user ? (
            <div className="mt-8 space-y-4">
              <ArenaButton
                type="button"
                onClick={handleGoogleLogin}
                loading={authMode === 'google'}
                disabled={authLoading}
                size="lg"
                icon={<LogIn className="h-5 w-5" aria-hidden />}
                fullWidth
              >
                {authMode === 'google' ? t('home.redirecting') : t('home.continueWithGoogle')}
              </ArenaButton>

              <button
                type="button"
                onClick={() => setShowEmailFallback((visible) => !visible)}
                className="text-sm font-bold uppercase tracking-normal text-slate-400 transition hover:text-cyan-100"
              >
                {showEmailFallback ? t('home.hideEmailLink') : t('home.useEmailLink')}
              </button>

              {showEmailFallback && (
                <form onSubmit={handleEmailLogin} className="space-y-4">
                  <label htmlFor="playhub-email" className="sr-only">{t('home.playHubEmail')}</label>
                  <Input
                    id="playhub-email"
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="player@example.com"
                    autoComplete="email"
                    required
                  />
                  <ArenaButton
                    type="submit"
                    loading={authMode === 'email'}
                    disabled={authLoading || magicLinkCoolingDown}
                    variant="ghost"
                    size="lg"
                    icon={<Mail className="h-5 w-5" aria-hidden />}
                    fullWidth
                  >
                    {authMode === 'email'
                      ? t('home.sending')
                      : magicLinkCoolingDown
                        ? t('home.resendIn', { time: formatCooldown(magicLinkCooldownSeconds) })
                        : magicLinkSentTo
                          ? t('home.resendLink')
                          : t('home.sendEmailLink')}
                  </ArenaButton>
                </form>
              )}

              {magicLinkSentTo && showEmailFallback && (
                <div className="rounded-xl border border-emerald-300/30 bg-emerald-500/10 p-4 text-sm text-emerald-100" aria-live="polite">
                  {t('home.loginLinkSent', { email: magicLinkSentTo })}
                  {magicLinkCoolingDown && (
                    <span className="block pt-1 text-emerald-100/80">
                      {t('home.resendAvailable', { time: formatCooldown(magicLinkCooldownSeconds) })}
                    </span>
                  )}
                </div>
              )}
            </div>
          ) : !polygonWallet ? (
            <div className="mt-8 space-y-4">
              <div className="rounded-xl border border-cyan-300/25 bg-cyan-500/10 p-4 text-sm text-cyan-100">
                {t('home.signedInAs', { name: profile?.display_name || profile?.username || user.email || t('nav.player') })}
              </div>
              <ArenaButton
                type="button"
                onClick={handleConnectPolygon}
                loading={authMode === 'polygon'}
                disabled={authLoading}
                size="lg"
                icon={<WalletCards className="h-5 w-5" aria-hidden />}
                fullWidth
              >
                {authMode === 'polygon' ? t('home.linking') : t('home.linkPolygonWallet')}
              </ArenaButton>
            </div>
          ) : null)}

          {!TRAINING_PREVIEW_ENABLED && (!user || (user && !polygonWallet)) && (
            <>
              <div className="mt-6 flex flex-col items-center justify-center gap-2 text-sm text-slate-400 sm:flex-row">
                <ShieldCheck className="h-4 w-4 text-cyan-200" aria-hidden />
                <span>{t('home.identityRequired')}</span>
                <span className="hidden text-slate-600 sm:inline">|</span>
                <span className="text-cyan-200">
                  {TRAINING_PREVIEW_ENABLED
                    ? t('home.noWalletNeeded')
                    : t('home.walletOnlyForPrizes')}
                </span>
              </div>

              {authError && (
                <div className="mt-6 rounded-xl border border-red-300/35 bg-red-500/10 p-4 text-sm text-red-100">
                  {authError}
                </div>
              )}
            </>
          )}

      </Panel>
    </div>
  );
};

export default Home;
