import { useEffect, useState } from 'react';

interface GoatCounterCountVars {
  path?: string;
  title?: string;
  referrer?: string;
  event?: boolean;
  no_session?: boolean;
}

interface GoatCounterGlobal {
  no_onload?: boolean;
  no_events?: boolean;
  no_session?: boolean;
  allow_local?: boolean;
  count?: (vars?: GoatCounterCountVars) => void;
}

declare global {
  interface Window {
    goatcounter?: GoatCounterGlobal;
  }
}

export type PageViewStatus = 'loading' | 'ready' | 'unavailable';

const DEFAULT_GOATCOUNTER_CODE = 'mahin-mama';
const SCRIPT_ID = 'goatcounter-analytics-script';
const FETCH_TIMEOUT_MS = 6000;

let hasRecordedCurrentLoad = false;

function getGoatCounterSiteCode(): string {
  const configured = import.meta.env.VITE_GOATCOUNTER_CODE;
  if (typeof configured === 'string' && configured.trim().length > 0) {
    return configured.trim().replace(/^https?:\/\//i, '').replace(/\.goatcounter\.com.*$/i, '');
  }
  return DEFAULT_GOATCOUNTER_CODE;
}

function formatCountValue(rawCount: unknown): string | null {
  if (typeof rawCount === 'number' && Number.isFinite(rawCount) && rawCount >= 0) {
    return new Intl.NumberFormat('en-US').format(Math.floor(rawCount));
  }
  if (typeof rawCount === 'string') {
    const cleaned = rawCount.trim();
    if (!cleaned) return null;
    const numeric = Number(cleaned.replace(/,/g, ''));
    if (Number.isFinite(numeric) && numeric >= 0) {
      return new Intl.NumberFormat('en-US').format(Math.floor(numeric));
    }
    return cleaned;
  }
  return null;
}

/**
 * Loads GoatCounter asynchronously without blocking render, records every page load
 * and reload (bypassing session deduplication via `no_session: true`), and fetches
 * the public total lifetime pageview count from GoatCounter's JSON counter endpoint.
 */
export function useGoatCounter(): {
  totalViews: string | null;
  status: PageViewStatus;
} {
  const [totalViews, setTotalViews] = useState<string | null>(null);
  const [status, setStatus] = useState<PageViewStatus>('loading');

  useEffect(() => {
    const siteCode = getGoatCounterSiteCode();
    if (!siteCode) {
      setStatus('unavailable');
      return;
    }

    const baseUrl = `https://${siteCode}.goatcounter.com`;
    const allowLocal = import.meta.env.VITE_GOATCOUNTER_ALLOW_LOCAL === 'true';

    // 1. Configure GoatCounter globally to count every pageview (no session deduplication)
    let cancelled = false;
    let refreshTimerId: number | undefined;

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

    const loadTotalPageViews = async () => {
      try {
        const response = await fetch(`${baseUrl}/counter/TOTAL.json`, {
          method: 'GET',
          mode: 'cors',
          cache: 'no-store',
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(`Counter request failed with status ${response.status}`);
        }

        const payload = (await response.json()) as { count?: unknown };
        const formatted = formatCountValue(payload?.count);

        if (!cancelled) {
          if (formatted !== null) {
            setTotalViews(formatted);
            setStatus('ready');
          } else {
            setStatus('unavailable');
          }
        }
      } catch {
        if (!cancelled) {
          setStatus((prev) => (prev === 'ready' ? 'ready' : 'unavailable'));
        }
      } finally {
        window.clearTimeout(timeoutId);
      }
    };

    const recordCurrentPageLoad = () => {
      if (hasRecordedCurrentLoad) return;
      if (typeof window.goatcounter?.count === 'function') {
        hasRecordedCurrentLoad = true;
        window.goatcounter.count({
          path: window.location.pathname || '/',
          title: document.title,
          no_session: true,
        });
        refreshTimerId = window.setTimeout(() => {
          if (!cancelled) {
            void loadTotalPageViews();
          }
        }, 450);
      }
    };

    window.goatcounter = {
      ...(window.goatcounter ?? {}),
      no_onload: true,
      no_events: true,
      no_session: true,
      allow_local: allowLocal,
    };

    if (typeof window.goatcounter.count === 'function') {
      recordCurrentPageLoad();
    } else if (!document.getElementById(SCRIPT_ID)) {
      const script = document.createElement('script');
      script.id = SCRIPT_ID;
      script.src = 'https://gc.zgo.at/count.js';
      script.async = true;
      script.setAttribute('data-goatcounter', `${baseUrl}/count`);
      script.setAttribute(
        'data-goatcounter-settings',
        JSON.stringify({
          no_onload: true,
          no_events: true,
          no_session: true,
          allow_local: allowLocal,
        })
      );
      script.addEventListener('load', recordCurrentPageLoad, { once: true });
      script.addEventListener('error', () => {
        // Fail silently if blocked by browser privacy tools or offline
      });
      document.head.appendChild(script);
    }

    // 2. Asynchronously fetch public lifetime pageview total (no API key required)
    void loadTotalPageViews();

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
      if (refreshTimerId !== undefined) {
        window.clearTimeout(refreshTimerId);
      }
      controller.abort();
    };
  }, []);

  return { totalViews, status };
}
