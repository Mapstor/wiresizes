// WSZ-045 (D-44): Microsoft Clarity loads only for U.S. English browsers on the production host, only where Google
// Analytics may run, and only from the consent component; the privacy notice and the banner name it.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import {
  asksNotToTrack,
  CLARITY_HOSTS,
  CLARITY_PROJECT_ID,
  clarityAllowed,
  isEnglish,
  isUsTimeZone,
  US_TIME_ZONES,
  type ClarityVisitor,
} from '../src/lib/clarity-gate';

const repoRoot = join(import.meta.dirname, '..');
const read = (rel: string) => readFileSync(join(repoRoot, rel), 'utf8');

function filesUnder(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? filesUnder(path) : [path];
  });
}

const US_VISITOR: ClarityVisitor = {
  host: 'wiresizes.com',
  language: 'en-US',
  timeZone: 'America/Chicago',
  gpc: false,
  dnt: false,
};

describe('Clarity audience gate', () => {
  it('lets a U.S. English browser on the production host through', () => {
    assert.equal(clarityAllowed(US_VISITOR), true);
    assert.equal(clarityAllowed({ ...US_VISITOR, language: 'en', timeZone: 'America/Indianapolis' }), true);
    assert.equal(clarityAllowed({ ...US_VISITOR, language: 'en-GB', timeZone: 'Pacific/Honolulu' }), true);
    assert.equal(clarityAllowed({ ...US_VISITOR, timeZone: 'US/Eastern' }), true);
  });

  it('keeps every other browser out', () => {
    assert.equal(clarityAllowed({ ...US_VISITOR, language: 'en-GB', timeZone: 'Europe/Ljubljana' }), false);
    assert.equal(clarityAllowed({ ...US_VISITOR, timeZone: 'America/Toronto' }), false);
    assert.equal(clarityAllowed({ ...US_VISITOR, timeZone: 'America/Puerto_Rico' }), false);
    assert.equal(clarityAllowed({ ...US_VISITOR, timeZone: '' }), false);
    assert.equal(clarityAllowed({ ...US_VISITOR, language: 'es-US' }), false);
    assert.equal(clarityAllowed({ ...US_VISITOR, language: '' }), false);
    assert.equal(clarityAllowed({ ...US_VISITOR, gpc: true }), false);
    assert.equal(clarityAllowed({ ...US_VISITOR, dnt: true }), false);
    for (const host of ['localhost', '127.0.0.1', 'wiresizes-git-preview-mapstor.vercel.app', 'www.wiresizes.com']) {
      assert.equal(clarityAllowed({ ...US_VISITOR, host }), false, host);
    }
    assert.deepEqual(CLARITY_HOSTS, ['wiresizes.com']);
  });

  it('reads language, time zone and Do Not Track values', () => {
    assert.equal(isEnglish('EN-us'), true);
    assert.equal(isEnglish('eng'), false);
    assert.equal(isUsTimeZone('America/New_York'), true);
    assert.equal(isUsTimeZone('America/Mexico_City'), false);
    assert.equal(asksNotToTrack('1'), true);
    assert.equal(asksNotToTrack('yes'), true);
    for (const value of ['0', 'unspecified', null, undefined, 1]) assert.equal(asksNotToTrack(value), false, String(value));
  });

  it('lists 52 distinct time zones, each one a zone this ICU knows', () => {
    assert.equal(US_TIME_ZONES.length, 52);
    assert.equal(new Set(US_TIME_ZONES).size, 52);
    for (const zone of US_TIME_ZONES) {
      assert.doesNotThrow(() => new Intl.DateTimeFormat('en-US', { timeZone: zone }), zone);
    }
  });
});

describe('Clarity tag', () => {
  it('"clarity.ms/tag" appears in no file under src except src/components/analytics/Consent.tsx', () => {
    const files = filesUnder(join(repoRoot, 'src'))
      .filter((file) => readFileSync(file, 'utf8').includes('clarity.ms/tag'))
      .map((file) => relative(repoRoot, file));
    assert.deepEqual(files, [join('src', 'components', 'analytics', 'Consent.tsx')]);
  });

  it('the consent component loads it only from loadAnalytics and stops it on Reject', () => {
    const consent = read('src/components/analytics/Consent.tsx');
    const body = (name: string) => {
      const start = consent.indexOf(`function ${name}(`);
      assert.ok(start >= 0, name);
      return consent.slice(start, consent.indexOf('\nfunction ', start + 1));
    };
    assert.ok(body('loadAnalytics').includes('loadClarity();'));
    assert.ok(body('stopAnalytics').includes('stopClarity();'));
    assert.equal(consent.split('loadClarity();').length - 1, 1, 'loadClarity is called from loadAnalytics only');
    assert.match(consent, /'consentv2', \{ ad_Storage: 'denied', analytics_Storage: 'granted' \}/);
    assert.match(consent, /window\.clarity\?\.\('stop'\)/);
    assert.match(CLARITY_PROJECT_ID, /^[a-z0-9]{10}$/);
  });

  it('no element has the id "clarity", which would replace window.clarity', () => {
    const files = filesUnder(join(repoRoot, 'src'))
      .filter((file) => /\bid=["'{]+clarity["'}]/.test(readFileSync(file, 'utf8')))
      .map((file) => relative(repoRoot, file));
    assert.deepEqual(files, []);
  });

  it('the banner and the privacy notice name Microsoft Clarity and its two cookies', () => {
    assert.match(read('src/components/analytics/Consent.tsx'), /Google Analytics and Microsoft Clarity cookies/);
    const privacy = read('src/app/privacy/page.tsx');
    for (const text of ['Microsoft Clarity', '_clck', '_clsk', 'U.S. time zone', 'Global Privacy Control']) {
      assert.ok(privacy.includes(text), text);
    }
  });
});
