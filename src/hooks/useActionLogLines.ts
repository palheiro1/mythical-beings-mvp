import { useLayoutEffect, useRef, useState, type RefObject } from 'react';

/**
 * The height a child actually occupies inside its parent: its own box plus the
 * vertical margins that the flex/grid container has to reserve for it.
 */
function occupiedHeight(child: HTMLElement): number {
  const style = window.getComputedStyle(child);
  const margins = (parseFloat(style.marginTop) || 0) + (parseFloat(style.marginBottom) || 0);
  return child.getBoundingClientRect().height + margins;
}

/**
 * How many effect-log lines already fit beside the action buttons.
 *
 * The footer never grows: the log only receives the leftover height of the
 * 44px button row after the status text, the action meta and the wrapped
 * mobile context row take their share. A wrapped bar (mobile portrait) stacks
 * the context above the buttons, so its budget is zero by definition.
 */
export function useActionLogLines(root: RefObject<HTMLElement | null>): number {
  const [lines, setLines] = useState(0);
  const measured = useRef(0);
  const row = useRef(0);

  useLayoutEffect(() => {
    const container = root.current;
    if (!container) return;
    const find = <T extends HTMLElement>(selector: string) => container.querySelector<T>(selector);

    const apply = (next: number) => {
      // Safety net: whatever the log renders can never push the footer taller.
      // Written only on change so the element keeps no empty style attribute.
      const context = find('.wd-action-context');
      if (context) {
        const maxHeight = next > 0 ? `${row.current}px` : '';
        if (context.style.maxHeight !== maxHeight) context.style.maxHeight = maxHeight;
        const overflow = next > 0 ? 'hidden' : '';
        if (context.style.overflow !== overflow) context.style.overflow = overflow;
      }
      if (next === measured.current) return;
      measured.current = next;
      setLines(next);
    };

    // Re-queried on every run: the observer callback fires long after mount and
    // must see the current layout, not the one captured when it was created.
    const measure = () => {
      row.current = 0;
      const bar = find('.wd-actionbar');
      const context = find('.wd-action-context');
      const log = find('.wd-action-log');
      const buttons = find('.wd-action-buttons');
      if (!bar || !context || !log || !buttons) { apply(0); return; }
      if (window.getComputedStyle(bar).flexWrap === 'wrap') { apply(0); return; }
      row.current = buttons.getBoundingClientRect().height;
      const others = Array.from(context.children).reduce(
        (sum, child) => child.classList.contains('wd-action-log') ? sum : sum + occupiedHeight(child as HTMLElement),
        0,
      );
      const lineHeight = parseFloat(window.getComputedStyle(log).lineHeight) || 13;
      apply(Math.max(0, Math.floor((row.current - others) / lineHeight)));
    };

    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const buttons = find('.wd-action-buttons');
    if (!buttons) return;
    const observer = new ResizeObserver(() => measure());
    observer.observe(buttons);
    // Every other context row (status text, action meta) changes the leftover too.
    for (const child of find('.wd-action-context')?.children ?? []) {
      if (!child.classList.contains('wd-action-log')) observer.observe(child);
    }
    return () => observer.disconnect();
  }, [root]);

  return lines;
}
