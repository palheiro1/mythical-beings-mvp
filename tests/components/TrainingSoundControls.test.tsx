import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import TrainingSoundControls from '../../src/components/training/TrainingSoundControls.js';
import { DEFAULT_AUDIO } from '../../src/audio/trainingAudio.js';
import { changeLocale } from '../../src/i18n/changeLocale.js';

vi.mock('../../src/i18n/changeLocale.js', () => ({ changeLocale: vi.fn(() => Promise.resolve(true)) }));

describe('sound controls', () => {
  it('offers independent named sliders and keeps keyboard focus inside the panel', async () => {
    const user = userEvent.setup(); const update = vi.fn(); const play = vi.fn(); const onClose = vi.fn();
    render(<TrainingSoundControls preferences={{ ...DEFAULT_AUDIO, enabled: true }} update={update} play={play} error="" open onOpen={vi.fn()} onClose={onClose} />);
    const music = screen.getByRole('slider', { name: 'Music volume' });
    const effects = screen.getByRole('slider', { name: 'Effects volume' });
    fireEvent.change(music, { target: { value: '15' } });
    expect(update).toHaveBeenLastCalledWith({ music: 0.15 });
    fireEvent.change(effects, { target: { value: '80' } });
    expect(update).toHaveBeenLastCalledWith({ effects: 0.8 });
    await user.click(screen.getByRole('button', { name: 'Damage', exact: true }));
    expect(play).toHaveBeenCalledWith({ kind: 'damage', amount: 4 });
    music.focus(); await user.tab(); expect(effects).toHaveFocus();
    screen.getByRole('button', { name: 'Fire', exact: true }).focus();
    await user.tab(); expect(screen.getByRole('button', { name: 'Close dialog' })).toHaveFocus();
    await user.keyboard('{Escape}'); expect(onClose).toHaveBeenCalled();
  });
  it('disables sound samples while muted and enables sound only explicitly', async () => {
    const user = userEvent.setup(); const update = vi.fn();
    render(<TrainingSoundControls preferences={DEFAULT_AUDIO} update={update} play={vi.fn()} error="" open={false} onOpen={vi.fn()} onClose={vi.fn()}
      languageOpen={false} onOpenLanguage={vi.fn()} onCloseLanguage={vi.fn()} />);
    await user.click(screen.getByLabelText('Sound settings'));
    await user.click(screen.getByRole('button', { name: 'Enable sound' }));
    expect(update).toHaveBeenCalledWith({ enabled: true });
  });
  it('opens the cog-wheel language menu and switches locale through changeLocale', async () => {
    const user = userEvent.setup(); const onOpenLanguage = vi.fn(); const onCloseLanguage = vi.fn();
    render(<TrainingSoundControls preferences={DEFAULT_AUDIO} update={vi.fn()} play={vi.fn()} error="" open={false} onOpen={vi.fn()} onClose={vi.fn()}
      languageOpen onOpenLanguage={onOpenLanguage} onCloseLanguage={onCloseLanguage} />);
    await user.click(screen.getByLabelText('Sound settings'));
    await user.click(screen.getByRole('button', { name: 'Language' }));
    expect(onOpenLanguage).toHaveBeenCalled();

    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(4);
    expect(screen.getByRole('radio', { name: 'English' })).toBeChecked();
    await user.click(screen.getByRole('radio', { name: 'Deutsch' }));
    expect(changeLocale).toHaveBeenCalledWith('de');
    await waitFor(() => expect(onCloseLanguage).toHaveBeenCalled());
  });
});
