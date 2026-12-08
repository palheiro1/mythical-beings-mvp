import type { ReactNode } from 'react';
import { ArrowRight, BookOpen, ExternalLink, Swords } from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import DigitalCardFace from '../DigitalCardFace.js';
import { localizeCardName } from '../../i18n/engineText.js';
import { creatures as creatureData } from '@mythicalb/wisdom-duel-engine/catalog';
import type { Creature } from '../../game/types.js';
import { BUILD_LABEL } from '../../config/build.js';
import { CASUAL_DUELS_ENABLED, WEEKLY_CHALLENGE_ENABLED } from '../../config/release.js';

const heroCards = ['adaro', 'tarasca', 'tulpar'].map(id => creatureData.find(card => card.id === id) as Creature);

export default function TrainingLanding({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const { t } = useTranslation();
  return <div className="wd wd-landing">
    <section className="wd-hero" aria-labelledby="welcome-title">
      <div className="wd-hero-copy">
        <p className="wd-eyebrow">{t('landing.eyebrow')}</p>
        <h1 id="welcome-title">Wisdom Duel<span>{t('landing.heroTag')}</span></h1>
        <p className="wd-lead">{t('landing.lead')}</p>
        <div className="wd-hero-actions">
          <button className="wd-button wd-button-primary" onClick={() => navigate('/bot-selection?mode=guided')}><BookOpen size={18} />{t('landing.learnToPlay')}<ArrowRight size={18} /></button>
          <button className="wd-button" onClick={() => navigate('/bot-selection?mode=free')}>{t('nav.practice')}</button>
          {CASUAL_DUELS_ENABLED ? <>
            <Link className="wd-button" to="/duels/public"><Swords size={18} aria-hidden />{t('landing.freePlay')}</Link>
            <Link className="wd-button" to="/duels">{t('landing.challengeFriend')}</Link>
          </> : null}
          {WEEKLY_CHALLENGE_ENABLED ? <Link className="wd-button" to="/challenge">{t('landing.viewWeeklyChallenge')}<ArrowRight size={18} aria-hidden /></Link> : null}
          <Link className="wd-button" to="/league">{t('landing.ranked')}</Link>
          <Link className="wd-button" to="/standings">{t('landing.eloLeaderboard')}</Link>
          <Link className="wd-button" to="/hardcore">{t('landing.hardcore')}</Link>
          <Link className="wd-button" to="/watch">{t('landing.watchLive')}</Link>
        </div>
        <p className="wd-caption">{CASUAL_DUELS_ENABLED ? t('landing.captionMembers') : t('landing.captionSolo')}</p>
      </div>
      <div className="wd-hero-gallery" aria-label={t('landing.galleryLabel')}>
        {heroCards.map((card, i) => <figure key={card.id} className={`wd-hero-card wd-hero-card-${i}`}>
          <DigitalCardFace card={card} variant="detail" sizes="(max-width: 767px) 250px, 400px" />
          {/* `card.name` is engine-owned text, localized through the Phase 4 boundary. */}
          <figcaption>{localizeCardName(t, card.id, card.name)}</figcaption>
        </figure>)}
      </div>
    </section>
    <section className="wd-intro-strip" aria-label={t('landing.howDuelWorks')}>
      <div><span>01</span><p><strong>{t('landing.step1Title')}</strong>{t('landing.step1Desc')}</p></div>
      <div><span>02</span><p><strong>{t('landing.step2Title')}</strong>{t('landing.step2Desc')}</p></div>
      <div><span>03</span><p><strong>{t('landing.step3Title')}</strong>{t('landing.step3Desc')}</p></div>
    </section>
    <section className="wd-about" aria-labelledby="about-mythical">
      <div><p className="wd-eyebrow">{t('landing.aboutEyebrow')}</p><h2 id="about-mythical">{t('landing.aboutTitle')}</h2></div>
      <div><p>{t('landing.aboutPainted')} <strong>Ana Santiso</strong>. {t('landing.aboutUniverse')}</p>
        <p>{t('landing.physicalGame')}</p>
        <div className="wd-text-links"><a href="https://mythicalbeings.io/" target="_blank" rel="noreferrer">{t('landing.exploreUniverse')} <ExternalLink size={14} /></a><a href="https://www.kickstarter.com/projects/tarasca/mythical-beings-the-board-game/" target="_blank" rel="noreferrer">{t('landing.thePhysicalGame')} <ExternalLink size={14} /></a><Link to="/how-to-play">{t('landing.readRules')} <ArrowRight size={14} /></Link></div>
      </div>
    </section>
    <section id="account" className="wd-account" aria-label={t('landing.accountLabel')}>{children}</section>
    <footer className="wd-site-footer"><span>{t('landing.footerCredit')}</span><span>{BUILD_LABEL}</span></footer>
  </div>;
}
