// WSZ-004b: the /methodology section map (src/lib/methodology.ts) and the values its copy reads from the data modules
// (nothing on the page is typed). check-structure 24 holds the section map to the built pages; these tests hold it to
// the source registry and to chat's scope (WSZ-017 answers 10 and 12).
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseCsv } from '../src/lib/verified/csv.mjs';
import { attribution } from '../src/lib/verified/registry';
import { CITED_PAGE_NAMES, METHODOLOGY_EXTRA_SECTIONS, METHODOLOGY_ROUTE, METHODOLOGY_SECTIONS } from '../src/lib/methodology';
import { SERVICE_AMPACITY_PERCENT } from '../src/lib/verified/nec-310-12';
import { ROWS_240_4_D, max240_4D } from '../src/lib/verified/nec-240-4-d';
import { TABLE_AMBIENT } from '../src/lib/verified/nec-310-16';
import { REFERENCE_TEMP_C, resistanceAt, r20 } from '../src/lib/calculations/resistance';
import pageDates from '../src/data/page-dates.json';

const registry = new Map(parseCsv(readFileSync('research/data-sources.csv', 'utf8')).map((row) => [row.domain, row]));

describe('METHODOLOGY_SECTIONS', () => {
  it('has unique ids and domains, all verified, and no id shared with the extra sections', () => {
    const ids = [...METHODOLOGY_SECTIONS.map((s) => s.id), ...Object.values(METHODOLOGY_EXTRA_SECTIONS).map((s) => s.id)];
    assert.equal(new Set(ids).size, ids.length);
    const domains = METHODOLOGY_SECTIONS.map((s) => s.domain);
    assert.equal(new Set(domains).size, domains.length);
    for (const domain of domains) assert.equal(registry.get(domain)?.status, 'verified', domain);
  });

  it('leaves out the verified domains no live page cites', () => {
    const domains = new Set(METHODOLOGY_SECTIONS.map((s) => s.domain));
    for (const off of ['doe-efficiency-standards']) assert.ok(!domains.has(off), off);
  });

  it('has nec-110-14c since the 200 A guide (WSZ-008c), the ampacity calculator (WSZ-009a), the wire size calculator (WSZ-009b), the circuit breaker calculator (WSZ-009c), the range (WSZ-010b) and dryer (WSZ-010c) calculators the 100 A guide (WSZ-008d), the EV charger guide (WSZ-008e), the garage subpanel calculator (WSZ-008f), the RV hookup calculator (WSZ-011b), the hot tub calculator (WSZ-011d), the air conditioner calculator (WSZ-011e), the welder calculator (WSZ-011f) and the amp guides (WSZ-041, WSZ-042) use it', () => {
    const s = METHODOLOGY_SECTIONS.find((x) => x.domain === 'nec-110-14c');
    assert.deepEqual(s?.citedOn, [
      '/calculators/wire-size-calculator',
      '/calculators/ampacity-calculator',
      '/calculators/circuit-breaker-calculator',
      '/calculators/range-calculator',
      '/calculators/dryer-calculator',
      '/guides/wire-size-for-200-amp',
      '/guides/wire-size-for-100-amp',
      '/guides/wire-size-for-ev-charger',
      '/calculators/garage-subpanel-calculator',
      '/calculators/rv-hookup-calculator',
      '/calculators/hot-tub-calculator',
      '/calculators/air-conditioner-calculator',
      '/calculators/welder-calculator',
      '/guides/wire-size-for-50-amp',
      '/guides/wire-size-for-15-amp',
      '/guides/wire-size-for-20-amp',
      '/guides/wire-size-for-30-amp',
      '/guides/wire-size-for-40-amp',
      '/guides/wire-size-for-60-amp',
      '/guides/wire-size-for-70-80-90-amp',
      '/guides/wire-size-for-125-amp',
      // the worked problems on terminations (WSZ-049)
      '/guides/nec-table-310-16',
      // WSZ-050: the ampacity check of the voltage drop calculator and the first row of the chart's size table
      '/calculators/voltage-drop-calculator',
      '/guides/voltage-drop-chart',
      // the terminals of an SER feeder (WSZ-051)
      '/calculators/service-entrance-calculator',
      // WSZ-052: the smallest sizes of the formula and three-phase guides, the breaker limits of the metals guide
      '/guides/voltage-drop-formula',
      '/guides/three-phase-voltage-drop',
      '/guides/copper-vs-aluminum-wire',
      // WSZ-058: the questions on terminals
      '/guides/electrician-practice-test',
    ]);
  });

  it('has nec-continuous-load since the voltage drop and low voltage calculators quote its note (WSZ-006b, WSZ-006c), the wire size and circuit breaker calculators apply it (WSZ-009b, WSZ-009c) the two service guides quote it (WSZ-008c, WSZ-008d), the EV charger guide applies it (WSZ-008e) and the garage subpanel calculator quotes its note (WSZ-008f) and the amp guides quote it (WSZ-041, WSZ-042)', () => {
    const s = METHODOLOGY_SECTIONS.find((x) => x.domain === 'nec-continuous-load');
    assert.deepEqual(s?.citedOn, [
      '/calculators/wire-size-calculator',
      '/calculators/circuit-breaker-calculator',
      '/calculators/voltage-drop-calculator',
      '/calculators/low-voltage-calculator',
      '/guides/wire-size-for-200-amp',
      '/guides/wire-size-for-100-amp',
      '/guides/wire-size-for-ev-charger',
      '/calculators/garage-subpanel-calculator',
      '/guides/wire-size-for-50-amp',
      '/guides/wire-size-for-15-amp',
      '/guides/wire-size-for-20-amp',
      '/guides/wire-size-for-30-amp',
      '/guides/wire-size-for-40-amp',
      '/guides/wire-size-for-60-amp',
      '/guides/wire-size-for-70-80-90-amp',
      '/guides/wire-size-for-125-amp',
      // the table from kilowatts to the breaker and the wire (WSZ-049)
      '/calculators/kilowatts-to-amps-calculator',
      // WSZ-050: the voltage drop chart and the NEC voltage drop guide quote the feeder note
      '/guides/voltage-drop-chart',
      '/guides/nec-voltage-drop',
      // WSZ-052: the 3 % the worked examples aim for
      '/guides/voltage-drop-formula',
      '/guides/three-phase-voltage-drop',
      '/guides/copper-vs-aluminum-wire',
      // WSZ-053: the notes' 5 %, beside an article that sets no drop
      '/calculators/landscape-lighting-voltage-drop-calculator',
      // WSZ-058: the questions on continuous loads
      '/guides/electrician-practice-test',
    ]);
  });

  it('cites only named live pages, each section at least one', () => {
    for (const s of METHODOLOGY_SECTIONS) {
      assert.ok(s.citedOn.length > 0, s.domain);
      assert.equal(new Set(s.citedOn).size, s.citedOn.length, s.domain);
      for (const route of s.citedOn) assert.ok(CITED_PAGE_NAMES[route], `${s.domain}: ${route} has no name`);
    }
    // every named page is cited somewhere, so no name is left over
    const cited = new Set(METHODOLOGY_SECTIONS.flatMap((s) => s.citedOn));
    assert.deepEqual([...cited].sort(), Object.keys(CITED_PAGE_NAMES).sort());
  });

  it('has page dates for its route', () => {
    const dates = (pageDates as Record<string, { published: string; modified: string }>)[METHODOLOGY_ROUTE];
    assert.ok(dates);
    assert.ok(dates.published <= dates.modified);
  });
});

describe('values the /methodology copy reads', () => {
  it('attribution() gives the registry publisher', () => {
    for (const s of METHODOLOGY_SECTIONS) assert.equal(attribution(s.domain).publisher, registry.get(s.domain)?.publisher);
  });

  it('SERVICE_AMPACITY_PERCENT is the 83 % of the 310.12(A) and (B) rules', () => {
    assert.equal(SERVICE_AMPACITY_PERCENT, 83);
  });

  it('TABLE_AMBIENT is the 30 °C (86 °F) of the Table 310.16 title', () => {
    assert.deepEqual(TABLE_AMBIENT, { c: 30, f: 86 });
  });

  it('ROWS_240_4_D holds the unconditional limits the calculators apply and the conditional rows they skip', () => {
    const unconditional = ROWS_240_4_D.filter((row) => row.conditions === null).map((row) => `${row.size} ${row.material} ${row.max_ocpd_a}`);
    assert.deepEqual(unconditional.sort(), ['10 Al 25', '10 CCA 25', '10 Cu 30', '12 Al 15', '12 CCA 15', '12 Cu 20', '14 Cu 15'].sort());
    const conditional = ROWS_240_4_D.filter((row) => row.conditions !== null).map((row) => `${row.size} ${row.material}`);
    assert.deepEqual(conditional.sort(), ['14 CCA', '16 Cu', '18 Cu'].sort());
    for (const row of ROWS_240_4_D) assert.deepEqual(max240_4D(row.size, row.material), { max_ocpd_a: row.max_ocpd_a, conditions: row.conditions, status: row.status });
  });

  it('REFERENCE_TEMP_C is the temperature at which resistanceAt returns the 20 °C table value', () => {
    assert.equal(REFERENCE_TEMP_C, 20);
    assert.equal(resistanceAt('12', 'Cu', REFERENCE_TEMP_C), r20('12', 'Cu'));
  });
});
