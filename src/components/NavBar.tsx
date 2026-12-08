import { useRef } from 'react';
import { Link, NavLink, useMatch } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { BookOpen, Bot, Home, Languages, LogIn, LogOut, Swords, Trophy, User, UserCircle, WalletCards } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.js';
import LanguageMenu from './LanguageMenu.js';
import { cn } from './ui/cn.js';
import { formatAddress } from '../utils/format.js';
import { CASUAL_DUELS_ENABLED, PVP_ENABLED, TRAINING_PREVIEW_ENABLED, WEEKLY_CHALLENGE_ENABLED } from '../config/release.js';
import { BUILD_LABEL, BUILD_SHA } from '../config/build.js';

const NavBar: React.FC = () => {
  const { user, profile, polygonWallet, loading, signOut } = useAuth();
  const { t } = useTranslation();
  const practiceMatch = useMatch('/bot-game');

  if (practiceMatch) return null;

  const handleSignOut = async () => {
    try {
      await signOut();
      window.location.href = '/'; // Redirect to home page after sign out
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  const displayName = profile?.display_name ?? profile?.username;
  const identity = polygonWallet
    ? formatAddress(polygonWallet.address)
    : user?.isGuest
      ? t('nav.guest')
      : displayName || user?.email || t('nav.player');

  const languageSelector = <NavBarLanguage />;

  const navItems = [
    { to: '/', label: t('nav.home'), icon: Home },
    ...(TRAINING_PREVIEW_ENABLED
      ? [{ to: '/bot-selection', label: t('nav.training'), icon: Bot }]
      : user
        ? [{ to: '/league', label: t('nav.league'), icon: Swords }, { to: '/wagers', label: t('nav.wagers'), icon: WalletCards }, { to: '/bot-selection', label: t('nav.training'), icon: Bot }]
        : []),
    { to: '/how-to-play', label: t('nav.howToPlay'), icon: BookOpen },
    ...(CASUAL_DUELS_ENABLED ? [{ to: '/duels/public', label: t('nav.playerDuels'), icon: Swords }] : []),
    ...(WEEKLY_CHALLENGE_ENABLED ? [{ to: '/challenge', label: t('nav.challenge'), icon: Trophy }] : []),
    ...(PVP_ENABLED ? [{ to: '/standings', label: t('nav.standings'), icon: Trophy }] : []),
    ...(user && polygonWallet ? [{ to: '/profile', label: t('nav.profile'), icon: User }] : []),
  ];

  const navClass = ({ isActive }: { isActive: boolean }) => cn(
    'inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-bold uppercase tracking-normal transition',
    isActive
      ? 'border border-violet-300/35 bg-violet-500/15 text-violet-100'
      : 'text-slate-300 hover:bg-white/[0.06] hover:text-white',
  );

  if (TRAINING_PREVIEW_ENABLED) return (
    <nav className="wd wd-nav" aria-label={t('nav.label')}>
      <Link to="/" className="wd-brand" aria-label={t('nav.brandHome')}><img src="/logos/logo-header-dark.webp" alt="" width="52" height="39" /><span>Wisdom Duel</span></Link>
      <div className="wd-nav-links">
        <NavLink to="/bot-selection?mode=free" aria-label={t('nav.training')}><Bot size={17} /><span>{t('nav.practice')}</span></NavLink>
        {CASUAL_DUELS_ENABLED ? <NavLink to="/duels/public" aria-label={t('nav.playerDuels')}><Swords size={17} /><span>{t('nav.duels')}</span></NavLink> : null}
        {WEEKLY_CHALLENGE_ENABLED ? <NavLink to="/challenge" aria-label={t('nav.challenge')}><Trophy size={17} /><span>{t('nav.challengeShort')}</span></NavLink> : null}
        <NavLink to="/how-to-play" aria-label={t('nav.howToPlay')}><BookOpen size={17} /><span>{t('nav.rules')}</span></NavLink>
        {user && polygonWallet && <Link to="/profile" aria-label={t('nav.profile')}><User size={17} /></Link>}
        <NavBarLanguage />
        {user ? <button onClick={handleSignOut} aria-label={t('nav.signOut')}><LogOut size={17} /></button> : <Link to="/#account" aria-label={t('nav.signInToPlayHub')}><UserCircle size={17} /><span className="wd-account-label">{t('nav.account')}</span></Link>}
      </div>
    </nav>
  );

  return (
    <nav className="sticky top-0 z-40 flex h-[var(--navbar-height)] items-center justify-between border-b border-white/10 bg-[#060912]/88 px-4 text-white shadow-[0_18px_36px_-24px_rgba(0,0,0,0.9)] backdrop-blur-xl">
      <div className="flex min-w-0 items-center gap-5">
        <Link
          to={TRAINING_PREVIEW_ENABLED ? '/' : user ? '/competition' : '/'}
          className="group flex min-w-0 items-center gap-3"
          aria-label={t('nav.brandHome')}
        >
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-violet-300/30 bg-violet-500/10 shadow-[0_10px_24px_rgba(0,0,0,0.25)]">
            <img src="/logos/logo-header-dark.webp" alt="" width="520" height="388" aria-hidden className="h-7 w-7 object-contain opacity-90 transition group-hover:opacity-100" />
          </span>
          <span className="hidden min-w-0 flex-col leading-none sm:flex">
            <span className="font-display text-lg font-bold uppercase text-slate-100">Wisdom</span>
            <span className="text-[10px] font-bold uppercase tracking-normal text-violet-300">Duel</span>
          </span>
        </Link>

        {TRAINING_PREVIEW_ENABLED && (
          <span className="hidden items-center gap-1.5 rounded-md border border-amber-300/30 bg-amber-500/10 px-2 py-1 text-[11px] font-bold uppercase text-amber-100 md:inline-flex">
            <Bot className="h-3.5 w-3.5" aria-hidden />
            {t('nav.trainingPreview')}
          </span>
        )}

        <span className="hidden font-mono text-[10px] text-slate-600 xl:inline" title={t('nav.buildTitle', { sha: BUILD_SHA })} aria-label={t('nav.buildAria', { label: BUILD_LABEL })}>
          {BUILD_LABEL}
        </span>

        <div className="hidden items-center gap-1 lg:flex">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink key={item.to} to={item.to} className={navClass}>
                <Icon className="h-4 w-4" aria-hidden />
                {item.label}
              </NavLink>
            );
          })}
        </div>
      </div>

      <div className="flex items-center gap-3">
        {languageSelector}
        {loading ? (
          <div className="h-9 w-32 animate-pulse rounded-xl bg-white/10" />
        ) : (
          <>
            {!user ? (
              <Link to="/" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-amber-300/40 bg-amber-500/15 px-3 py-2 text-sm font-bold uppercase tracking-normal text-amber-100 transition hover:bg-amber-400/20">
                <LogIn className="h-4 w-4" aria-hidden />
                {t('nav.signIn')}
              </Link>
            ) : polygonWallet || TRAINING_PREVIEW_ENABLED ? (
              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-2 py-1.5">
                {polygonWallet && (
                  <Link to="/profile" className="hidden items-center gap-2 rounded-lg px-2 py-1 text-sm text-slate-200 transition hover:bg-white/[0.06] md:flex">
                    <UserCircle className="h-4 w-4 text-cyan-200" aria-hidden />
                    {t('nav.profile')}
                  </Link>
                )}
                <span className="max-w-[150px] truncate rounded-lg border border-cyan-300/20 bg-cyan-500/10 px-2.5 py-1 font-mono text-xs text-cyan-100">
                  {identity}
                </span>
                <button 
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold uppercase tracking-normal text-slate-300 transition hover:bg-red-500/12 hover:text-red-100"
                  aria-label={t('nav.signOut')}
                >
                  <LogOut className="h-4 w-4" aria-hidden />
                  {t('nav.signOut')}
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 rounded-xl border border-amber-300/20 bg-amber-500/[0.08] px-2 py-1.5">
                <Link to="/" className="inline-flex items-center gap-2 rounded-lg px-2 py-1 text-sm font-bold uppercase tracking-normal text-amber-100 transition hover:bg-white/[0.06]">
                  <WalletCards className="h-4 w-4" aria-hidden />
                  {t('nav.linkWallet')}
                </Link>
                <button
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold uppercase tracking-normal text-slate-300 transition hover:bg-red-500/12 hover:text-red-100"
                  aria-label={t('nav.signOut')}
                >
                  <LogOut className="h-4 w-4" aria-hidden />
                  {t('nav.signOut')}
                </button>
              </div>
            )}
          </>
        )}
      </div>

      <div className="fixed bottom-3 left-1/2 z-40 flex -translate-x-1/2 items-center gap-1 rounded-full border border-white/10 bg-[#060912]/90 px-2 py-1.5 shadow-2xl backdrop-blur-xl lg:hidden">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink key={item.to} to={item.to} className={({ isActive }) => cn('grid min-h-11 min-w-11 place-items-center rounded-full p-2 text-slate-300 transition', isActive ? 'bg-violet-500/20 text-violet-100' : 'hover:bg-white/[0.06] hover:text-white')} aria-label={item.label}>
              <Icon className="h-4 w-4" aria-hidden />
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
};

export default NavBar;

/**
 * Global language selector: available before entering any match, unlike the
 * in-arena cog-wheel entry. A dropdown wrapping the shared `LanguageMenu`.
 */
function NavBarLanguage() {
  const { t } = useTranslation();
  const details = useRef<HTMLDetailsElement>(null);
  return (
    <details
      ref={details}
      className="wd-nav-language"
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
      }}
    >
      <summary className="wd-nav-language-summary" title={t('language.label')}>
        <Languages size={17} aria-hidden />
        <span className="wd-account-label">{t('language.label')}</span>
      </summary>
      <div className="wd-nav-language-panel">
        <LanguageMenu onLocaleChanged={() => {
          if (details.current) details.current.open = false;
        }} />
      </div>
    </details>
  );
}
