// WSZ-051: aluminum SER cable by its numbers, the neutral rule, the message that names the breaker a load needs, and the
// addresses of tables that live inside another page. The expected cables and breakers are worked here by hand from the
// source tables, not through the functions that render them.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import nextConfig from '../next.config';
import se from '../data/verified/nec-338-2023.json';
import southwire from '../data/verified/ser-cable-southwire.json';
import dwelling from '../data/verified/nec-310-12.json';
import { parseCsv } from '../src/lib/verified/csv.mjs';
import { SER_CABLES, serForFeeder, serForService, twoConductorName } from '../src/lib/ser-cable';
import { SE_BUNDLED_ABOVE_CABLES, SE_SMALL_IN_INSULATION, seRef } from '../src/lib/verified/nec-338';
import type { SeRuleId } from '../src/lib/verified/nec-338';
import { NEUTRAL_REF } from '../src/lib/verified/nec-310-12';
import { columnKey, table31016 } from '../src/lib/verified/nec-310-16';
import { areaCmil } from '../src/lib/verified/awg';
import { isSizingError, sizeConductor } from '../src/lib/calculations/conductor-sizing';
import type { SizeKey } from '../src/lib/verified/awg';
import { METHODOLOGY_SECTIONS } from '../src/lib/methodology';
import { ROUTES } from '../src/lib/routes';

const repoRoot = join(import.meta.dirname, '..');
const read = (rel: string) => readFileSync(join(repoRoot, rel), 'utf8');

describe('aluminum SER cable', () => {
  // read off Table 310.16's aluminum columns, Table 240.6(A) and Table 310.12 by hand on 2026-12-22:
  // name, 60 °C, 75 °C, largest feeder breaker at 75 °C, dwelling rating
  const TABLE: [string, number, number, number, number | null][] = [
    ['8-8-8-8', 35, 40, 40, null],
    ['6-6-6-6', 40, 50, 50, null],
    ['4-4-4-6', 55, 65, 70, null],
    ['2-2-2-4', 75, 90, 90, 100],
    ['1-1-1-3', 85, 100, 100, 110],
    ['1/0-1/0-1/0-2', 100, 120, 125, 125],
    ['2/0-2/0-2/0-1', 115, 135, 150, 150],
    ['3/0-3/0-3/0-1/0', 130, 155, 175, 175],
    ['4/0-4/0-4/0-2/0', 150, 180, 200, 200],
    ['250-250-250-3/0', 170, 205, 225, 225],
  ];

  it('has the ten cables with an insulated neutral, each with its ampacities, breaker and dwelling rating', () => {
    assert.deepEqual(SER_CABLES.map((c) => [c.name, c.a60, c.a75, c.breakerA, c.serviceA]), TABLE);
    for (const c of SER_CABLES) assert.equal(c.nextSizeUp, c.breakerA > c.a75, c.name);
  });

  it('agrees with Southwire’s sheet, whose ampacities are the 75 °C column of Table 310.16', () => {
    assert.equal(southwire.status, 'VERIFIED-MFR-2026');
    assert.equal(southwire.three_conductor.length, 10);
    for (const r of southwire.three_conductor) {
      assert.equal(r.a75, table31016(r.size as SizeKey, columnKey('Al', 75)), r.size);
      assert.ok(areaCmil(r.ground as SizeKey) <= areaCmil(r.size as SizeKey), `${r.size}: the ground is no larger than the hots`);
    }
  });

  it('picks the cables the guides name', () => {
    assert.deepEqual([serForService(100), serForFeeder(100, 75), serForFeeder(100, 60)].map((c) => c.name), ['2-2-2-4', '1-1-1-3', '1/0-1/0-1/0-2']);
    assert.deepEqual([serForService(125), serForFeeder(125, 75)].map((c) => c.name), ['1/0-1/0-1/0-2', '2/0-2/0-2/0-1']);
    assert.deepEqual([serForService(200), serForFeeder(200, 75)].map((c) => c.name), ['4/0-4/0-4/0-2/0', '250-250-250-3/0']);
    assert.deepEqual([serForFeeder(60, 75), serForFeeder(60, 60)].map((c) => c.name), ['4-4-4-6', '2-2-2-4']);
    assert.equal(twoConductorName('4/0'), '4/0-4/0-2/0');
    assert.throws(() => serForFeeder(400, 75));
    assert.throws(() => twoConductorName('2/0'));
  });
});

describe('Article 338 and the neutral of a dwelling service', () => {
  const allow = parseCsv(read('research/nec-sections-allowlist.csv')) as Record<string, string>[];

  it('every rule comes from an NFPA document of the 2023 text and is on the allowlist', () => {
    assert.equal(se.status, 'VERIFIED-2023');
    assert.match(se.source.url, /^https:\/\/docinfofiles\.nfpa\.org\//);
    const refs: Record<SeRuleId, string> = {
      'bare-conductor': '338.10(B)(2)',
      'no-334-80': '338.10(B)(4)(a)(1)',
      'bundled-in-insulation': '338.10(B)(4)(a)(2)',
      'small-in-insulation': '338.10(B)(4)(a)(3)',
      underground: '338.12(A)(2)',
      'use-indoors': '338.12(B)(1)',
    };
    assert.equal(se.rules.length, Object.keys(refs).length);
    for (const [id, ref] of Object.entries(refs)) assert.equal(seRef(id as SeRuleId), ref);
    for (const ref of ['338.10(B)(2)', '338.12(A)(2)', '338.10(B)(4)(a)', '310.12(D)']) {
      assert.ok(allow.some((r) => r.ref === ref && r.edition === '2023' && r.status === 'verified'), ref);
    }
    assert.equal(SE_BUNDLED_ABOVE_CABLES, 2);
    assert.deepEqual(SE_SMALL_IN_INSULATION, { maxSize: '10', columnC: 60 });
  });

  it('310.12(D) is read, with its evidence', () => {
    assert.equal(NEUTRAL_REF, '310.12(D)');
    assert.equal(dwelling.neutral.status, 'VERIFIED-2023');
    assert.match(dwelling.neutral.rule, /220\.61/);
    assert.ok(dwelling.neutral.evidence.some((e) => e.includes('First Revision 8374')));
  });

  it('/methodology and the pages name the same sources', () => {
    const cited = (domain: string) => METHODOLOGY_SECTIONS.find((s) => s.domain === domain)?.citedOn ?? [];
    const guides = ['200', '125', '100', '60', '40', '50', '70-80-90'].map((a) => `/guides/wire-size-for-${a}-amp`);
    assert.deepEqual(cited('mfr-southwire-ser'), ['/calculators/service-entrance-calculator', ...guides]);
    assert.deepEqual(cited('nec-338-se-cable'), ['/calculators/service-entrance-calculator', ...guides, '/calculators/garage-subpanel-calculator']);
    for (const route of cited('nec-338-se-cable')) {
      const page = read(`src/app${route}/page.tsx`);
      assert.ok(page.includes("seRef('underground')"), `${route} says where SE cable may not go`);
    }
    for (const route of guides) assert.ok(read(`src/app${route}/page.tsx`).includes('service-entrance-calculator#ser-cable'), route);
  });
});

describe('small things a visitor meets', () => {
  it('a load above the breaker chosen gets the breaker it needs, not a dead end', () => {
    for (const [file, word] of [['WireSizeTool', 'breaker'], ['GarageSubpanelTool', 'feeder']]) {
      const tool = read(`src/components/calculators/${file}.tsx`);
      assert.match(tool, new RegExp(`needs \\$\\{indefiniteArticle\\(fits\\)\\} \\$\\{formatValue\\(fits\\)\\} A ${word} or larger`), file);
      assert.ok(!tool.includes('Enter up to ${formatValue(rating)}'), file);
    }
  });

  it('a step never shows a drop larger than the supply', () => {
    const at = (lengthFt: number) => {
      const r = sizeConductor({ ocpdA: 15, material: 'Cu', wiringMethod: 'cable', termination: 'unknown', loadA: 15, continuous: false, lengthFt, volts: 120, phase: 'single', vdTargetPct: 3 });
      assert.ok(!isSizingError(r));
      return r.steps.join(' ');
    };
    // 14 AWG at 15 A drops 94.22 V over 1,000 ft of a 120 V circuit, 78.51 %; over 2,000 ft it would be 188.43 V
    assert.match(at(1000), /94\.22 V, 78\.51 %/);
    assert.match(at(2000), /more than the whole supply voltage/);
    assert.ok(!/1\d\d\.\d+ %/.test(at(2000)));
  });

  it('a table that lives inside another page has an address that leads to it', async () => {
    const redirects = (await nextConfig.redirects?.()) ?? [];
    const pages = new Set(ROUTES.map((r) => r.path));
    for (const source of ['/guides/nec-table-250-122', '/guides/nec-table-250-66', '/guides/nec-table-310-12', '/guides/nec-table-310-15-b-16']) {
      const r = redirects.find((x) => x.source === source);
      assert.ok(r && 'permanent' in r && r.permanent, source);
      const [path, id] = r.destination.split('#');
      assert.ok(pages.has(path), `${source} leads to ${path}`);
      if (id) assert.ok(read(`src/app${path}/page.tsx`).includes(`id="${id}"`), `${path} has #${id}`);
      assert.ok(!pages.has(source), `${source} is not a page of its own`);
    }
  });
});
