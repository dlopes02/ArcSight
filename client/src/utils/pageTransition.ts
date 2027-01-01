import { flushSync } from 'react-dom';

/**
 * Swaps the page with a directional transition (styles in page-transition.css).
 * Browsers without the View Transitions API only get the CSS entrance of the new panels.
 */
export function runPageTransition(direction: 'forward' | 'back', update: () => void): void {
  document.documentElement.dataset.navDirection = direction;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedMotion || typeof document.startViewTransition !== 'function') {
    update();
    return;
  }

  const transition = document.startViewTransition(() => flushSync(update));
  // Rejects when a quick second click skips this transition; the page still changes
  transition.ready.catch(() => undefined);
}
