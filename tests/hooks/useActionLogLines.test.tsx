import { useRef } from 'react';
import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useActionLogLines } from '../../src/hooks/useActionLogLines.js';

const layout = { wrap: 'nowrap', row: 44, status: 18, meta: 0, metaMargin: 0 };

interface FakeObserver {
  callback: ResizeObserverCallback;
  targets: Element[];
}

const observers: FakeObserver[] = [];

function Footer() {
  const root = useRef<HTMLDivElement>(null);
  const lines = useActionLogLines(root);
  return <div ref={root}>
    <footer className="wd-actionbar">
      <div className="wd-action-context" data-testid="context">
        <p>Your turn</p>
        <ol className="wd-action-log"><li><span className="wd-action-log-turn">T1</span><span className="wd-action-log-line">Draw Lepidoptera</span></li></ol>
        <div className="wd-action-meta"><span>2 / 3 actions left</span></div>
      </div>
      <div className="wd-action-buttons"><button type="button">End Turn</button></div>
    </footer>
    <output data-testid="lines">{lines}</output>
  </div>;
}

function context() {
  return screen.getByTestId('context');
}

function fireResize() {
  act(() => {
    for (const observer of observers) observer.callback([], {} as ResizeObserver);
  });
}

beforeEach(() => {
  layout.wrap = 'nowrap';
  layout.row = 44;
  layout.status = 18;
  layout.meta = 0;
  layout.metaMargin = 0;
  observers.length = 0;
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    const height = this.classList.contains('wd-action-buttons')
      ? layout.row
      : this.classList.contains('wd-action-meta')
        ? layout.meta
        : this.tagName === 'P'
          ? layout.status
          : 0;
    return new DOMRect(0, 0, 100, height);
  });
  vi.spyOn(window, 'getComputedStyle').mockImplementation((element: Element) => ({
    flexWrap: element.classList.contains('wd-actionbar') ? layout.wrap : 'nowrap',
    lineHeight: element.classList.contains('wd-action-log') ? '13px' : 'normal',
    marginTop: element.classList.contains('wd-action-meta') ? `${layout.metaMargin}px` : '0px',
    marginBottom: '0px',
  }) as unknown as CSSStyleDeclaration);
  vi.stubGlobal('ResizeObserver', class {
    callback: ResizeObserverCallback;
    targets: Element[] = [];
    constructor(callback: ResizeObserverCallback) {
      this.callback = callback;
      observers.push(this);
    }
    observe(target: Element) { this.targets.push(target); }
    unobserve() {}
    disconnect() {}
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('useActionLogLines', () => {
  it('gives a wrapped footer no line budget at all', () => {
    layout.wrap = 'wrap';
    render(<Footer />);
    expect(screen.getByTestId('lines')).toHaveTextContent('0');
    expect(context().style.maxHeight).toBe('');
    expect(context().style.overflow).toBe('');
  });

  it('counts the lines the button row has left after the status text', () => {
    render(<Footer />);
    expect(screen.getByTestId('lines')).toHaveTextContent('2');
    expect(context().style.maxHeight).toBe('44px');
    expect(context().style.overflow).toBe('hidden');
  });

  it('rounds down to zero when the remaining space is under one line', () => {
    layout.status = 39.5;
    render(<Footer />);
    expect(screen.getByTestId('lines')).toHaveTextContent('0');
    expect(context().style.maxHeight).toBe('');
    expect(context().style.overflow).toBe('');
  });

  it('budgets for the margins the action meta reserves above its box', () => {
    // A realistic meta row: 12px box + 5px margin-top = 17px actually occupied.
    layout.row = 60;
    layout.meta = 12;
    layout.metaMargin = 5;
    render(<Footer />);
    // (60 - 18 - 17) / 13 = 1.92 → one line; ignoring the margin would show two.
    expect(screen.getByTestId('lines')).toHaveTextContent('1');
    expect(context().style.maxHeight).toBe('60px');
  });

  it('fits one more line when the same meta box has no margin', () => {
    layout.row = 60;
    layout.meta = 12;
    render(<Footer />);
    // (60 - 18 - 12) / 13 = 2.3 → two lines.
    expect(screen.getByTestId('lines')).toHaveTextContent('2');
  });

  it('observes the button row and every other context row, never the log itself', () => {
    render(<Footer />);
    expect(observers).toHaveLength(1);
    expect(observers[0].targets).toHaveLength(3);
    expect(observers[0].targets[0]).toHaveClass('wd-action-buttons');
    expect(observers[0].targets[1].tagName).toBe('P');
    expect(observers[0].targets[2]).toHaveClass('wd-action-meta');
  });

  it('remeasures when the status line grows', () => {
    render(<Footer />);
    expect(screen.getByTestId('lines')).toHaveTextContent('2');
    layout.status = 26;
    fireResize();
    // (44 - 26) / 13 = 1.38 → one line left.
    expect(screen.getByTestId('lines')).toHaveTextContent('1');
    layout.status = 44;
    fireResize();
    expect(screen.getByTestId('lines')).toHaveTextContent('0');
    expect(context().style.maxHeight).toBe('');
  });

  it('remeasures when the action meta row grows', () => {
    layout.row = 60;
    render(<Footer />);
    // (60 - 18) / 13 = 3.23 → three lines with no meta row at all.
    expect(screen.getByTestId('lines')).toHaveTextContent('3');
    layout.meta = 12;
    layout.metaMargin = 5;
    fireResize();
    expect(screen.getByTestId('lines')).toHaveTextContent('1');
  });
});
