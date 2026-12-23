'use client';

// Google Analytics 4 and Microsoft Clarity behind consent. Consent Mode v2 defaults are set before anything loads:
// ad signals always denied, analytics_storage denied. A stored choice (localStorage "ws-consent") decides; without
// one, visitors from the EU, the EEA, the UK and Switzerland (or with no country header) see the banner and nothing
// loads until "Accept analytics"; everyone else gets Google Analytics with analytics_storage granted. Clarity loads
// whenever Google Analytics may, but only for the browsers src/lib/clarity-gate.ts lets through (D-44), with its
// advertising signal denied; Reject stops it and deletes its cookies, and it starts again on the next full page load
// after an Accept. "Cookie settings" in the footer reopens the banner for every visitor. Banner copy from
// research/trust-pages-copy.md ("Cookie banner").
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from '@/components/look/SiteLink';
import { asksNotToTrack, CLARITY_PROJECT_ID, clarityAllowed } from '@/lib/clarity-gate';

const MEASUREMENT_ID = 'G-T871GVJZE2';
const GTAG_SRC = `https://www.googletagmanager.com/gtag/js?id=${MEASUREMENT_ID}`;
const CHOICE_KEY = 'ws-consent';
const REGION_KEY = 'ws-consent-region';
const OPEN_EVENT = 'ws-open-cookie-settings';
const GA_COOKIES = ['_ga', `_ga_${MEASUREMENT_ID.slice(2)}`];
const CLARITY_SRC = `https://www.clarity.ms/tag/${CLARITY_PROJECT_ID}`;
const CLARITY_COOKIES = ['_clck', '_clsk'];

type Choice = 'granted' | 'denied';
type ClarityFn = ((...args: unknown[]) => void) & { q?: unknown[] };

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    clarity?: ClarityFn;
  }
}

function readStorage(storage: 'local' | 'session', key: string): string | null {
  try {
    return (storage === 'local' ? window.localStorage : window.sessionStorage).getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(storage: 'local' | 'session', key: string, value: string): void {
  try {
    (storage === 'local' ? window.localStorage : window.sessionStorage).setItem(key, value);
  } catch {
    // storage unavailable: the choice lasts for this page view only
  }
}

function gtag(...args: unknown[]): void {
  window.gtag?.(...args);
}

/** Consent Mode v2 defaults, before any Google script loads. */
function setConsentDefaults(): void {
  if (window.gtag) return;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtagShim() {
    // gtag.js reads the arguments object itself
    window.dataLayer!.push(arguments);
  };
  gtag('consent', 'default', {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: 'denied',
  });
}

function deleteCookies(names: readonly string[]): void {
  const domains = [undefined, '.wiresizes.com', window.location.hostname];
  for (const name of names) {
    for (const domain of domains) {
      document.cookie = `${name}=; Max-Age=0; path=/${domain ? `; domain=${domain}` : ''}`;
    }
  }
}

/** The browser passes Clarity's audience gate (src/lib/clarity-gate.ts). */
function clarityAudience(): boolean {
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean; msDoNotTrack?: string | null };
  let timeZone = '';
  try {
    timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? '';
  } catch {
    return false;
  }
  return clarityAllowed({
    host: window.location.hostname,
    language: navigator.language ?? '',
    timeZone,
    gpc: nav.globalPrivacyControl === true,
    dnt: [nav.doNotTrack, (window as unknown as { doNotTrack?: unknown }).doNotTrack, nav.msDoNotTrack].some(asksNotToTrack),
  });
}

// off: never started on this page load; queued: the tag waits for an idle moment; loaded: the tag is on the page;
// stopped: Reject stopped it, and it stays off until the next full page load
let clarityState: 'off' | 'queued' | 'loaded' | 'stopped' = 'off';

function loadClarity(): void {
  if (clarityState !== 'off' || !clarityAudience()) return;
  clarityState = 'queued';
  if (!window.clarity) {
    // Microsoft's loader: calls made before the tag arrives wait in a queue of argument lists
    const queue: ClarityFn = function clarityQueue() {
      // the queue holds arguments objects, as in Microsoft's own snippet
      // eslint-disable-next-line prefer-rest-params
      (queue.q = queue.q || []).push(arguments);
    };
    window.clarity = queue;
  }
  // Analytics cookies only: Clarity shares nothing with Microsoft Ads when ad_Storage is denied
  window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' });
  const addTag = () => {
    if (clarityState !== 'queued') return;
    clarityState = 'loaded';
    const script = document.createElement('script');
    script.async = true;
    script.src = CLARITY_SRC;
    document.head.appendChild(script);
  };
  // after the page's own work, so the recorder never delays a calculator
  if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(addTag, { timeout: 4000 });
  else setTimeout(addTag, 2000);
}

function stopClarity(): void {
  if (clarityState === 'queued' || clarityState === 'loaded') {
    window.clarity?.('consentv2', { ad_Storage: 'denied', analytics_Storage: 'denied' });
    window.clarity?.('stop');
    clarityState = 'stopped';
  }
  deleteCookies(CLARITY_COOKIES);
}

let gaLoaded = false;

function loadAnalytics(): void {
  gtag('consent', 'update', { analytics_storage: 'granted' });
  (window as unknown as Record<string, unknown>)[`ga-disable-${MEASUREMENT_ID}`] = false;
  loadClarity();
  if (gaLoaded) return;
  gaLoaded = true;
  const script = document.createElement('script');
  script.async = true;
  script.src = GTAG_SRC;
  document.head.appendChild(script);
  gtag('js', new Date());
  gtag('config', MEASUREMENT_ID);
}

function stopAnalytics(): void {
  gtag('consent', 'update', { analytics_storage: 'denied' });
  if (gaLoaded) (window as unknown as Record<string, unknown>)[`ga-disable-${MEASUREMENT_ID}`] = true;
  deleteCookies(GA_COOKIES);
  stopClarity();
}

/** true: the banner must ask first; false: analytics may run. Local test override: ?consent-region=eu|other. */
async function regionNeedsConsent(): Promise<boolean> {
  const host = window.location.hostname;
  if (host === 'localhost' || host === '127.0.0.1') {
    const override = new URLSearchParams(window.location.search).get('consent-region');
    if (override === 'eu') return true;
    if (override === 'other') return false;
  }
  const cached = readStorage('session', REGION_KEY);
  if (cached === 'true' || cached === 'false') return cached === 'true';
  try {
    const response = await fetch('/api/consent-region', { cache: 'no-store' });
    const data = (await response.json()) as { consent?: unknown };
    const consent = data.consent !== false;
    writeStorage('session', REGION_KEY, String(consent));
    return consent;
  } catch {
    return true;
  }
}

export function Consent() {
  const [showBanner, setShowBanner] = useState(false);
  const bannerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setConsentDefaults();
    const open = () => setShowBanner(true);
    window.addEventListener(OPEN_EVENT, open);
    let active = true;
    const stored = readStorage('local', CHOICE_KEY);
    if (stored === 'granted') {
      loadAnalytics();
    } else if (stored !== 'denied') {
      regionNeedsConsent().then((needsConsent) => {
        if (!active) return;
        if (needsConsent) setShowBanner(true);
        else loadAnalytics();
      });
    }
    return () => {
      active = false;
      window.removeEventListener(OPEN_EVENT, open);
    };
  }, []);

  // Pad the page by the banner's height while it shows, so it never covers the footer
  useEffect(() => {
    const banner = bannerRef.current;
    if (!showBanner || !banner) return;
    const pad = () => {
      document.body.style.paddingBottom = `${banner.offsetHeight}px`;
    };
    pad();
    const observer = new ResizeObserver(pad);
    observer.observe(banner);
    return () => {
      observer.disconnect();
      document.body.style.paddingBottom = '';
    };
  }, [showBanner]);

  const choose = useCallback((choice: Choice) => {
    writeStorage('local', CHOICE_KEY, choice);
    if (choice === 'granted') loadAnalytics();
    else stopAnalytics();
    setShowBanner(false);
  }, []);

  if (!showBanner) return null;

  return (
    <div
      ref={bannerRef}
      role="region"
      data-cookie-banner=""
      aria-label="Cookie choice"
      className="fixed inset-x-0 bottom-0 z-50 border-t-2 border-ink bg-white font-display"
    >
      <div className="container flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[15px] leading-snug text-ink">
          {"We'd like to use Google Analytics and Microsoft Clarity cookies to see which pages people read and where they get stuck."}{' '}
          <Link href="/privacy" className="text-ink underline decoration-cut-line decoration-2 underline-offset-[3px] hover:text-cut-deep">
            Privacy notice
          </Link>
        </p>
        <div className="grid grid-cols-2 gap-3 sm:w-80">
          <button
            type="button"
            onClick={() => choose('granted')}
            className="w-full rounded-md border border-ink bg-white px-4 py-2 text-[15px] font-semibold text-ink transition-colors hover:bg-ink hover:text-white focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            Accept analytics
          </button>
          <button
            type="button"
            onClick={() => choose('denied')}
            className="w-full rounded-md border border-ink bg-white px-4 py-2 text-[15px] font-semibold text-ink transition-colors hover:bg-ink hover:text-white focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            Reject
          </button>
        </div>
      </div>
    </div>
  );
}

/** Footer button that reopens the cookie banner. */
export function CookieSettingsButton({ className }: { className?: string }) {
  return (
    <button type="button" className={className} onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))}>
      Cookie settings
    </button>
  );
}
