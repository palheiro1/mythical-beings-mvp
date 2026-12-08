import { useTranslation } from 'react-i18next';
import type { ActionLogEntry } from '../../utils/actionLog.js';

/**
 * The footer effect log. It always renders its list — even empty, at 0px — so
 * useActionLogLines can measure the real line box before showing anything.
 * Screen readers get movement announcements from the arena's sr-only live
 * region, so this log stays silent (aria-live="off").
 */
export default function ActionLog({ entries, lines }: { entries: readonly ActionLogEntry[]; lines: number }) {
  const { t } = useTranslation();
  const visible = lines > 0 ? entries.slice(-lines) : [];
  return <ol className="wd-action-log" role="log" aria-live="off" aria-label={t('table.recentActions')}>
    {visible.map((entry) => <li key={entry.id}>
      <span className="wd-action-log-turn" aria-hidden="true">T{entry.turn}</span>
      <span className="wd-action-log-line">{entry.line}</span>
    </li>)}
  </ol>;
}
