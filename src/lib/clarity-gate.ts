// Microsoft Clarity's audience (DEVLOG D-44). Clarity records sessions, so it loads only for the visitors the owner
// reads it for: browsers set to English in a U.S. time zone, on the production host, without a Global Privacy
// Control or Do Not Track signal (Clarity itself ignores Do Not Track), and only where the visitor's analytics choice
// lets Google Analytics run (src/components/analytics/Consent.tsx). The privacy notice states these rules in words:
// keep it in step with this file. Pure module, run by tests/wsz045-clarity.test.ts.

/** The Clarity project of wiresizes.com. */
export const CLARITY_PROJECT_ID = 'ztwbg14lmc';

/** Clarity loads on the production host only: never on previews, localhost or another host. */
export const CLARITY_HOSTS: readonly string[] = ['wiresizes.com'];

/**
 * The United States' IANA time zones: the rows of the tz database's zone1970.tab that list US (America/Phoenix is
 * shared with Canada), the older names that link to them in its backward file (ICU still reports some, such as
 * America/Indianapolis), and the four POSIX-style zones that follow U.S. rules. Puerto Rico, Guam and the other
 * territories have their own country codes there and are not in the list.
 */
export const US_TIME_ZONES: readonly string[] = [
  'America/New_York',
  'America/Detroit',
  'America/Kentucky/Louisville',
  'America/Kentucky/Monticello',
  'America/Indiana/Indianapolis',
  'America/Indiana/Vincennes',
  'America/Indiana/Winamac',
  'America/Indiana/Marengo',
  'America/Indiana/Petersburg',
  'America/Indiana/Vevay',
  'America/Chicago',
  'America/Indiana/Tell_City',
  'America/Indiana/Knox',
  'America/Menominee',
  'America/North_Dakota/Center',
  'America/North_Dakota/New_Salem',
  'America/North_Dakota/Beulah',
  'America/Denver',
  'America/Boise',
  'America/Phoenix',
  'America/Los_Angeles',
  'America/Anchorage',
  'America/Juneau',
  'America/Sitka',
  'America/Metlakatla',
  'America/Yakutat',
  'America/Nome',
  'America/Adak',
  'Pacific/Honolulu',
  // backward links
  'America/Atka',
  'America/Fort_Wayne',
  'America/Indianapolis',
  'America/Knox_IN',
  'America/Louisville',
  'America/Shiprock',
  'Navajo',
  'Pacific/Johnston',
  'US/Alaska',
  'US/Aleutian',
  'US/Arizona',
  'US/Central',
  'US/East-Indiana',
  'US/Eastern',
  'US/Hawaii',
  'US/Indiana-Starke',
  'US/Michigan',
  'US/Mountain',
  'US/Pacific',
  // POSIX-style zones with U.S. daylight saving rules
  'EST5EDT',
  'CST6CDT',
  'MST7MDT',
  'PST8PDT',
];

const US_ZONE_SET = new Set(US_TIME_ZONES);

export function isUsTimeZone(timeZone: string): boolean {
  return US_ZONE_SET.has(timeZone);
}

/** The browser's first language is English (en, en-US, en-GB, …). */
export function isEnglish(language: string): boolean {
  return /^en(?:-|$)/i.test(language);
}

/** A Do Not Track value that asks not to be tracked ("1", or "yes" in older browsers). */
export function asksNotToTrack(value: unknown): boolean {
  return value === '1' || value === 'yes';
}

export interface ClarityVisitor {
  host: string;
  language: string;
  timeZone: string;
  /** navigator.globalPrivacyControl === true */
  gpc: boolean;
  /** Do Not Track asks not to be tracked (navigator.doNotTrack, window.doNotTrack or navigator.msDoNotTrack) */
  dnt: boolean;
}

/** May Clarity load for this browser? The analytics choice is checked by the caller, before this. */
export function clarityAllowed(visitor: ClarityVisitor): boolean {
  return (
    CLARITY_HOSTS.includes(visitor.host) &&
    !visitor.gpc &&
    !visitor.dnt &&
    isEnglish(visitor.language) &&
    isUsTimeZone(visitor.timeZone)
  );
}
