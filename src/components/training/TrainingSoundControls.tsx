import { Languages, Settings, SlidersHorizontal, Volume2, VolumeX } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { AudioPreferences, TrainingSound } from '../../audio/trainingAudio.js';
import LanguageMenu from '../LanguageMenu.js';
import TrainingDialog from './TrainingDialog.js';

const samples: { key: 'card' | 'rotation' | 'damage' | 'defense' | 'water' | 'earth' | 'air' | 'fire'; sound: TrainingSound }[] = [
  { key: 'card', sound: { kind: 'place', element: 'neutral' } },
  { key: 'rotation', sound: { kind: 'rotate' } },
  { key: 'damage', sound: { kind: 'damage', amount: 4 } },
  { key: 'defense', sound: { kind: 'block' } },
  { key: 'water', sound: { kind: 'effect', element: 'water' } },
  { key: 'earth', sound: { kind: 'effect', element: 'earth' } },
  { key: 'air', sound: { kind: 'effect', element: 'air' } },
  { key: 'fire', sound: { kind: 'effect', element: 'fire' } },
];

export default function TrainingSoundControls({ preferences, update, error, play, open, onOpen, onClose, languageOpen, onOpenLanguage, onCloseLanguage }: {
  preferences: AudioPreferences; update: (patch: Partial<AudioPreferences>) => void; error: string; play: (sound: TrainingSound) => void;
  open: boolean; onOpen: () => void; onClose: () => void;
  languageOpen: boolean; onOpenLanguage: () => void; onCloseLanguage: () => void;
}) {
  const { t } = useTranslation();
  /** Shared by every menu button that opens a dialog: restore summary focus, then close. */
  const closeMenu = (event: React.MouseEvent<HTMLButtonElement>) => {
    const menu = event.currentTarget.closest('details');
    if (menu) {
      menu.querySelector('summary')?.focus();
      menu.open = false;
    }
  };
  return <div className="wd-sound-controls">
    <details className="wd-sound-menu" onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
    }} onKeyDown={event => {
      const menu = event.currentTarget;
      if (event.key !== 'Escape' || !menu.open) return;
      event.preventDefault();
      menu.open = false;
      menu.querySelector('summary')?.focus();
    }}>
      <summary className="wd-icon-button" aria-label={t('audio.settingsLabel')} title={t('audio.settingsLabel')}><Settings size={19} aria-hidden="true" /></summary>
      <div className="wd-sound-menu-items">
        <button type="button" className="wd-button" aria-label={preferences.enabled ? t('audio.muteSound') : t('audio.enableSound')} aria-pressed={preferences.enabled} onClick={() => update({ enabled: !preferences.enabled })}>
          {preferences.enabled ? <Volume2 size={17} aria-hidden="true" /> : <VolumeX size={17} aria-hidden="true" />}
          {preferences.enabled ? t('audio.soundOn') : t('audio.soundOff')}
        </button>
        <button type="button" className="wd-button" onClick={event => { closeMenu(event); onOpen(); }}>
          <SlidersHorizontal size={16} aria-hidden="true" />{t('audio.settings')}
        </button>
        <button type="button" className="wd-button" onClick={event => { closeMenu(event); onOpenLanguage(); }}>
          <Languages size={16} aria-hidden="true" />{t('language.label')}
        </button>
      </div>
    </details>
    {open && <TrainingDialog title={t('audio.dialogTitle')} onClose={onClose}>
      <p>{t('audio.dialogIntro')}</p>
      <div className="wd-sound-panel">
        <button className="wd-button" aria-pressed={preferences.enabled} onClick={() => update({ enabled: !preferences.enabled })}>{preferences.enabled ? t('audio.muteAll') : t('audio.enableSound')}</button>
        <label>{t('audio.music')} <output>{Math.round(preferences.music * 100)}%</output><input aria-label={t('audio.musicVolume')} type="range" min="0" max="100" step="1" value={Math.round(preferences.music * 100)} onChange={event => update({ music: Number(event.target.value) / 100 })} /></label>
        <label>{t('audio.effects')} <output>{Math.round(preferences.effects * 100)}%</output><input aria-label={t('audio.effectsVolume')} type="range" min="0" max="100" step="1" value={Math.round(preferences.effects * 100)} onChange={event => update({ effects: Number(event.target.value) / 100 })} /></label>
        <p className="wd-caption">{t('audio.dialogCaption')}</p>
        <div className="wd-sound-samples">{samples.map(({ key, sound }) => <button key={key} className="wd-button" disabled={!preferences.enabled || !preferences.effects} onClick={() => play(sound)}>{t(`audio.sample.${key}`)}</button>)}</div>
        {error && <p role="status">{error}</p>}
      </div>
    </TrainingDialog>}
    {languageOpen && <TrainingDialog title={t('language.label')} onClose={onCloseLanguage}>
      <LanguageMenu onLocaleChanged={onCloseLanguage} />
    </TrainingDialog>}
    {error && !open && <span className="sr-only" role="status">{error}</span>}
  </div>;
}
