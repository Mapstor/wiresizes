// WSZ-049 (D-48 to D-51): what the second Microsoft Clarity read and Search Console's crawl report led to. The answer
// follows the inputs, and Calculate brings the answer itself into view, not only the result's title line; a result leads
// back to its form; the phone menu closes on a tap outside; the site's links load the page behind them only once the
// reader points at, touches or tabs to one; tables fit a phone or show that they go on; two font files serve every page.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { scrollToAnswer } from '../src/lib/hooks/useCalculatorForm';

const repoRoot = join(import.meta.dirname, '..');
const read = (rel: string) => readFileSync(join(repoRoot, rel), 'utf8');
function sources(dir: string): string[] {
  return readdirSync(join(repoRoot, dir)).flatMap((name) => {
    const rel = join(dir, name);
    return statSync(join(repoRoot, rel)).isDirectory() ? sources(rel) : /\.tsx?$/.test(name) ? [rel] : [];
  });
}

describe('scrollToAnswer: how far Calculate moves the page', () => {
  const phone = { header: 65, width: 390, height: 664, sectionHeight: 1400 };
  const laptop = { header: 65, width: 1366, height: 650, sectionHeight: 1100 };

  it('leaves the page alone while the first answers already show', () => {
    assert.equal(scrollToAnswer({ ...phone, sectionTop: 100 }), 0);
    assert.equal(scrollToAnswer({ ...phone, sectionTop: 304 }), 0, '304 + 360 = 664, the last position that fits');
    assert.equal(scrollToAnswer({ ...laptop, sectionTop: 290 }), 0);
  });

  it('puts the result under the site header on a phone', () => {
    // the button at the bottom of the screen: the result starts below the fold
    assert.equal(scrollToAnswer({ ...phone, sectionTop: 704 }), 704 - 65);
    assert.equal(scrollToAnswer({ ...phone, sectionTop: 305 }), 305 - 65);
  });

  it('moves a wider window only as far as the answer needs, so the form stays in view', () => {
    assert.equal(scrollToAnswer({ ...laptop, sectionTop: 690 }), 690 + 360 - 650);
    assert.equal(scrollToAnswer({ ...laptop, sectionTop: 291 }), 1);
  });

  it('never moves a result above the site header', () => {
    // a window too low for the whole answer: the result's top still ends under the header
    assert.equal(scrollToAnswer({ ...laptop, height: 300, sectionTop: 320 }), 320 - 65);
  });

  it('brings back a result that starts above the window', () => {
    assert.equal(scrollToAnswer({ ...phone, sectionTop: -200 }), -265);
    assert.equal(scrollToAnswer({ ...laptop, sectionTop: -200 }), -265);
  });

  it('asks for no more than a short result has', () => {
    assert.equal(scrollToAnswer({ ...laptop, sectionHeight: 200, sectionTop: 450 }), 0, '450 + 200 = 650');
    assert.equal(scrollToAnswer({ ...laptop, sectionHeight: 200, sectionTop: 500 }), 50);
  });
});

describe('every calculator uses the shared moves', () => {
  const tools = readdirSync(join(repoRoot, 'src/components/calculators')).filter((f) => f.endsWith('Tool.tsx'));

  it('Calculate goes through focusResults, from a heading inside the result section', () => {
    assert.equal(tools.length, 24);
    for (const file of tools) {
      const src = read(`src/components/calculators/${file}`);
      assert.match(src, /focusResults\(headingRef\.current\)/, file);
      const sections = src.match(/<section aria-labelledby="result-heading"/g)?.length ?? 0;
      assert.ok(sections >= 1, `${file}: a result section`);
      assert.equal(src.match(/ref=\{headingRef\}/g)?.length, sections, `${file}: one heading per result section`);
      assert.match(src, /<ResultActions shareUrl=\{shareUrl\} \/>/, `${file}: the actions under the result`);
    }
  });

  it('from 1024 px the answer and its working stand side by side (D-53)', () => {
    const styles = read('src/components/look/styles.ts');
    assert.match(styles, /export const RESULT_SPLIT =\s*'mt-10 border-t-2 border-ink pt-6 lg:grid lg:grid-cols-2/);
    assert.match(styles, /export const RESULT_WORK = 'lg:row-span-2 /);
    const split = tools.filter((f) => read(`src/components/calculators/${f}`).includes('className={RESULT_SPLIT}'));
    const steps = tools.filter((f) => read(`src/components/calculators/${f}`).includes('className={RESULT_STEPS}'));
    // the load calculator already lists its two methods side by side
    assert.deepEqual(tools.filter((f) => !split.includes(f) && !steps.includes(f)), ['ResidentialLoadTool.tsx']);
    for (const f of split) {
      const src = read(`src/components/calculators/${f}`);
      assert.equal(src.match(/className=\{RESULT_WORK\}/g)?.length, src.match(/className=\{RESULT_SPLIT\}/g)?.length, `${f}: one working column per answer`);
      // the buttons are the grid's third child, so they land under the answer
      assert.match(src, /<\/div>\n      <ResultActions shareUrl=\{shareUrl\} \/>\n    <\/section>/, f);
    }
  });

  it('a result leads back to its form without opening a keyboard', () => {
    const actions = read('src/components/look/ResultActions.tsx');
    assert.match(actions, /onClick=\{\(e\) => focusForm\(e\.currentTarget\)\}/);
    assert.match(actions, />\s*Change the inputs\s*</);
    const hook = read('src/lib/hooks/useCalculatorForm.ts');
    const fn = hook.slice(hook.indexOf('export function focusForm'), hook.indexOf('/**\n * Share-link state.'));
    assert.match(fn, /form\.tabIndex = -1;/, 'the form itself takes the focus, not a text field');
    assert.match(hook, /prefers-reduced-motion: reduce/);
  });
});

describe('the answer follows the inputs', () => {
  const tools = readdirSync(join(repoRoot, 'src/components/calculators')).filter((f) => f.endsWith('Tool.tsx'));
  const hook = read('src/lib/hooks/useCalculatorForm.ts');
  const live = hook.slice(hook.indexOf('export function useLiveAnswer'), hook.indexOf('/** Calculate with valid inputs'));

  it('in every calculator, from its own untouched form', () => {
    for (const file of tools) {
      const src = read(`src/components/calculators/${file}`);
      assert.match(src, /const stale = useLiveAnswer\(inputs, DEFAULTS(\[mode\])?, (compute|\(i\) => compute\(mode, i\)), setResult\);/, file);
      assert.match(src, /setInputs\(DEFAULTS(\[mode\])?\);\s*setResult\(null\);/, `${file}: Reset goes back to that same form, so no answer returns after it`);
      assert.match(src, /\{result && stale && <StaleNote \/>\}/, `${file}: an answer for older inputs says so`);
      assert.doesNotMatch(src, /Press Calculate to update/, file);
    }
  });

  it('without moving the page or the focus, soon enough to count as the visitor\'s own change', () => {
    assert.doesNotMatch(live, /focus|scroll/i);
    const ms = Number(/const LIVE_MS = (\d+);/.exec(hook)?.[1]);
    assert.ok(ms >= 150 && ms <= 300, `${ms} ms: after a pause in the typing, within the 500 ms of a layout shift the visitor caused`);
  });

  it('and the address follows it without counting as a new page', () => {
    assert.match(hook, /History\.prototype\.replaceState\.call\(window\.history, window\.history\.state, ''/);
    assert.doesNotMatch(hook, /window\.history\.replaceState\(/);
    // one event per calculator and visit, and never the inputs
    assert.match(hook, /window\.gtag\?\.\('event', 'calculator_answer'\);\s*window\.clarity\?\.\('event', 'calculator_answer'\);/);
  });
});

describe('reference tables on phones', () => {
  const css = read('src/app/globals.css');
  const table = read('src/components/content/DataTable.tsx');

  it('close up below 640 px and mark a table that still runs past the screen', () => {
    for (const cls of ['max-sm:min-w-0', 'max-sm:px-1']) assert.ok(table.includes(cls), cls);
    assert.match(table, /<div className="table-edge">\s*<div\s+role="region"[\s\S]*?data-table-scroller=""/);
    assert.match(css, /\.table-edge\[data-cut\]::after \{/);
    assert.match(css, /@media print \{\s*\.no-print,\s*\.table-edge::after \{/, 'no fade on paper');
    assert.match(read('src/app/layout.tsx'), /<TableEdge \/>/);
  });

  it('Table 310.16 keeps all six columns and the AWG chart opens with the ones people look up', () => {
    const nec = read('src/app/guides/nec-table-310-16/page.tsx');
    assert.match(nec, /<DataTable variant="ruled" dense id="ampacity-table"/);
    const awg = read('src/app/guides/awg-wire-size-chart/page.tsx');
    const main = awg.slice(awg.indexOf('id="awg-table"'), awg.indexOf('</DataTable>', awg.indexOf('id="awg-table"')));
    const order = ['Diameter', 'Area, mm²', 'Copper ampacity, A', 'Ω per 1,000 ft', 'Area, cmil'].map((h) => main.indexOf(h));
    assert.ok(order.every((at, k) => at > 0 && (k === 0 || at > order[k - 1])), `columns in order: ${order}`);
  });
});

describe('the two font files', () => {
  it('carry every page, preloaded, with fallbacks of the same width', () => {
    const fonts = read('src/app/fonts.ts');
    assert.deepEqual([...fonts.matchAll(/src: '\.\.\/fonts\/([a-z-]+\.woff2)'/g)].map((m) => m[1]), ['archivo.woff2', 'azeret-mono.woff2']);
    assert.doesNotMatch(fonts, /preload: false/);
    for (const f of ['archivo.woff2', 'azeret-mono.woff2']) {
      const bytes = statSync(join(repoRoot, 'src/fonts', f)).size;
      assert.ok(bytes < 40_000, `${f}: ${bytes} bytes`);
    }
    assert.ok(!sources('src').some((f) => /@fontsource/.test(read(f))));
    const css = read('src/app/globals.css');
    for (const family of ['Archivo on Arial', 'Archivo on Roboto']) {
      const weights = [...css.matchAll(new RegExp(`font-family: '${family}';\\s*font-weight: (\\d+);`, 'g'))].map((m) => m[1]);
      assert.deepEqual(weights, ['400', '500', '600', '700', '800'], family);
    }
    assert.match(css, /font-family: 'Azeret on Courier';/);
  });
});

describe('links load the page behind them on intent only', () => {
  it('next/link is imported by SiteLink alone', () => {
    const direct = sources('src').filter((f) => /from ['"]next\/link['"]/.test(read(f)));
    assert.deepEqual(direct.map((f) => relative('src', f)), ['components/look/SiteLink.tsx']);
  });

  it('SiteLink prefetches after the pointer, a touch or the focus reaches it', () => {
    const src = read('src/components/look/SiteLink.tsx');
    assert.ok(src.startsWith("'use client';"));
    assert.match(src, /prefetch=\{wanted \? null : false\}/);
    for (const event of ['onMouseEnter', 'onTouchStart', 'onFocus']) {
      assert.match(src, new RegExp(`${event}=\\{\\(e\\) => \\{\\s*setWanted\\(true\\);\\s*${event}\\?\\.\\(e\\);`), event);
    }
    assert.match(src, /Omit<ComponentProps<typeof NextLink>, 'prefetch'>/, 'no page can turn it back on');
  });
});

describe('the phone menu', () => {
  it('closes on a tap outside the header and on Escape, and cleans up', () => {
    const src = read('src/components/layout/Header.tsx');
    assert.match(src, /if \(!headerRef\.current\?\.contains\(e\.target as Node\)\) setMobileMenuOpen\(false\);/);
    assert.match(src, /if \(e\.key !== 'Escape'\) return;/);
    assert.match(src, /menuButtonRef\.current\?\.focus\(\);/);
    for (const type of ['pointerdown', 'keydown']) {
      assert.ok(src.includes(`document.addEventListener('${type}'`), `adds ${type}`);
      assert.ok(src.includes(`document.removeEventListener('${type}'`), `removes ${type}`);
    }
  });
});
