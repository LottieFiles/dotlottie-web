import { useEffect, useState } from 'react';

const TRIED = 'isolation-tried';

/**
 * Has the page be cross-origin isolated, so that scripts can use threads: where the server does not
 * send the headers for it, a service worker adds them and the page is loaded once more. True once
 * that is settled, also where it cannot be done.
 */
export function useIsolation(path: string): boolean {
  const [isSettled, setIsSettled] = useState(window.crossOriginIsolated);

  useEffect(() => {
    if (window.crossOriginIsolated) {
      sessionStorage.removeItem(TRIED);

      return undefined;
    }

    let isGone = false;
    const settle = (): void => {
      if (!isGone) setIsSettled(true);
    };

    if (!('serviceWorker' in navigator) || sessionStorage.getItem(TRIED)) {
      settle();

      return undefined;
    }

    const base = import.meta.env.BASE_URL;
    navigator.serviceWorker
      .register(`${base}isolate-scripts.js`, { scope: `${base}${path}` })
      .then(async (registration) => {
        const worker = registration.installing ?? registration.waiting;
        if (!registration.active && worker) {
          await new Promise<void>((resolve) => {
            worker.addEventListener('statechange', () => {
              if (worker.state === 'activated' || worker.state === 'redundant') resolve();
            });
          });
        }
        if (isGone) return;
        // Only once, or a browser that never isolates the page would load it for ever.
        sessionStorage.setItem(TRIED, 'true');
        window.location.reload();
      })
      .catch(settle);

    return () => {
      isGone = true;
    };
  }, [path]);

  return isSettled;
}
