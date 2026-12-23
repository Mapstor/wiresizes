#!/usr/bin/env node
// WSZ-054 (D-58): draws the chart pictures described in src/lib/chart-pictures.ts. Each becomes public/charts/<id>.png,
// 1600 × 1200 px: an ink panel with the title and a drawing to scale, the ruled table beside it, in the site's own two
// typefaces. The first picture of a page also gives public/drawings/<page>.png, 1200 × 630 px: the wires alone, without a
// word, for the page's sharing tags and structured data. src/assets/site-card.png is the card of every other page. Writes src/data/chart-pictures.json (page, size, a hash of what is drawn, one of the file and every value in
// the picture's tables), which the pages, the sitemap, the tests and check-structure read. Run it after any change to chart-pictures.ts or to the data behind it:
//   npm run charts                 every picture
//   npm run charts -- <id> <id>    only these (the manifest keeps the others)
//   npm run charts -- --html DIR   also keep the pages it photographs, to look at in a browser
// Needs Chrome (CHROME_PATH, default /usr/bin/google-chrome); puppeteer-core is a dev dependency and sharp comes with next.
import { mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pictureHash, shortHash } from './lib/picture-hash.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const require = createRequire(join(root, 'package.json'));
const puppeteer = require('puppeteer-core');
const sharp = require('sharp');

const { CHART_PICTURES, pagePicture, pictureDrawing, pictureSources, pictureValues } = await import('../src/lib/chart-pictures.ts');
const { AWG_DEFINITION, AWG_TABLE, conductor, sizeKeyFromAwgName } = await import('../src/lib/verified/awg.ts');
const { SCENES, SCENE_WIDTH, runPath } = await import('../src/lib/burial-scene.ts');
const { pile } = await import('../src/components/look/pile.ts');
const { COPPER, INSULATION } = await import('../src/lib/insulation.ts');
const { fanStrands } = await import('../src/lib/wire-fan.ts');
const { PANEL, panelHeight, panelRowHeight, panelWires } = await import('../src/lib/panel-drawing.ts');

const WIDTH = 1600;
const HEIGHT = 1200;
const OUT = join(root, 'public', 'charts');
const CARD = { width: 1200, height: 630 };
const DRAWINGS = join(root, 'public', 'drawings');
const SITE_CARD = join(root, 'src', 'assets', 'site-card.png');
const MANIFEST = join(root, 'src', 'data', 'chart-pictures.json');

const args = process.argv.slice(2);
const htmlAt = args.indexOf('--html');
const htmlDir = htmlAt >= 0 ? args[htmlAt + 1] : null;
const only = args.filter((a, i) => !a.startsWith('--') && !(htmlAt >= 0 && i === htmlAt + 1));
for (const id of only) if (!CHART_PICTURES.some((p) => p.id === id)) throw new Error(`no picture named ${id}`);

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** A sentence whose numbers stay on the line of their units. */
const prose = (s) => esc(s).replace(/(\d) (°C|°F|%|A|V|ft|AWG|kcmil|kVA)(?![A-Za-z])/g, '$1\u00a0$2');
const font = (file) => readFileSync(join(root, 'src', 'fonts', file)).toString('base64');

const CSS = `
@font-face{font-family:Archivo;src:url(data:font/woff2;base64,${font('archivo.woff2')}) format('woff2');font-weight:400 800}
@font-face{font-family:'Azeret Mono';src:url(data:font/woff2;base64,${font('azeret-mono.woff2')}) format('woff2');font-weight:400 700}
*{box-sizing:border-box;margin:0;padding:0}
html{background:#fff}
body{width:${WIDTH}px;height:${HEIGHT}px;color:#111;font-family:Archivo,Arial,sans-serif;position:relative;overflow:hidden;-webkit-font-smoothing:antialiased}
.panel{position:absolute;inset:0 auto 0 0;width:640px;padding:62px 52px 50px 60px;background:#111;color:#fff;display:flex;flex-direction:column}
h1{font-weight:800;font-size:112px;line-height:.945;letter-spacing:-.042em;margin-left:-5px;white-space:nowrap}
h1 span{display:block}
.sub{font-weight:500;font-size:29px;line-height:1.24;letter-spacing:-.01em;margin-top:24px;color:#e2ddd7;text-wrap:balance}
.art{flex:1;min-height:0;display:flex;flex-direction:column;justify-content:center;padding:26px 0 24px}
.cap{font-size:21px;line-height:1.35;color:#cfc8c1;margin-top:20px;text-wrap:balance}
.brand{border-top:2px solid #fff;padding-top:14px;font-weight:800;font-size:34px;letter-spacing:-.035em;line-height:1.1}
.main{position:absolute;left:686px;right:52px;top:54px;bottom:46px;display:flex;flex-direction:column}
.tables{flex:1;min-height:0;display:flex;flex-direction:column;gap:30px}
.t{display:flex;flex-direction:column;min-height:0}
.t h2{font-weight:600;font-size:23px;line-height:1.25;letter-spacing:-.01em;margin-bottom:10px}
table{border-collapse:collapse;table-layout:fixed;width:100%;height:100%}
thead tr:first-child th{border-top:5px double #111}
th{font-weight:600;font-size:20px;line-height:1.15;color:#2b2b2b;text-align:right;vertical-align:bottom;padding:9px 12px 9px 6px;border-bottom:1.5px solid #111}
th.g{text-align:center;padding-left:4px;padding-right:4px}
th.k{text-align:left;padding-left:2px}
td{font-family:'Azeret Mono',monospace;text-align:right;padding:0 12px 0 6px;border-bottom:1.5px solid #ebe7e2;line-height:1.05;white-space:nowrap}
td.k{text-align:left;font-weight:600;padding-left:2px}
td.n,th.n{padding-left:40px}
td.m b{font-weight:700;background:#f5e3d3;box-shadow:0 0 0 7px #f5e3d3}
td.w{font-family:Archivo,Arial,sans-serif;font-size:.92em;letter-spacing:-.005em;text-align:left;white-space:normal;line-height:1.12;padding-left:2px}
th.w{text-align:left;padding-left:2px}
td .none{color:#b9b2ab}
td .c{display:flex;height:1em;align-items:center;justify-content:flex-end;gap:12px}
td .c i{flex:none;display:flex;align-items:center;justify-content:center}
td .c svg{flex:none}
td .p{display:flex;align-items:center;gap:11px}
td .p i{flex:none;display:flex;gap:4px}
td .p svg{flex:none}
td .p.o{flex-direction:column;align-items:flex-start;gap:7px}
tr.five td{border-bottom-color:#8f877f}
tbody tr:last-child td{border-bottom:3px solid #111}
td.s{font-family:Archivo,Arial,sans-serif;font-weight:800;letter-spacing:-.015em;text-align:left;padding-left:2px}
th.s{text-align:left;padding-left:2px}
tr.group td{font-family:Archivo,Arial,sans-serif;font-weight:800;font-size:1.06em;letter-spacing:-.02em;text-align:left;padding:11px 0 3px 2px;border-bottom:1.5px solid #111;vertical-align:bottom}
tbody tr.group:first-child td{padding-top:7px}
.foot{font-size:19px;line-height:1.38;color:#2b2b2b;margin-top:15px}
.foot .src{color:#666;font-size:16px;margin-top:5px}
.panel table{height:auto}
.panel h2{font-weight:600;font-size:23px;line-height:1.25;margin-bottom:10px}
.panel thead tr:first-child th{border-top:4px double #fff}
.panel th{color:#e2ddd7;border-bottom-color:#fff;font-size:18px;padding-top:7px;padding-bottom:7px}
.panel td{border-bottom-color:#3a3835;padding-top:9px;padding-bottom:9px;font-size:21px}
.panel td.w{font-size:19.5px;letter-spacing:-.01em}
.panel tr.five td{border-bottom-color:#7a736b}
.panel tbody tr:last-child td{border-bottom:3px solid #fff}
.discs{display:flex;align-items:flex-end;justify-content:space-between}
.pair{display:flex;align-items:flex-end;gap:26px}
.d{display:flex;flex-direction:column;align-items:center;gap:14px}
.d b{font-weight:800;letter-spacing:-.02em;font-size:32px;line-height:1.05;white-space:nowrap}
.d span{font-size:22px;line-height:1.2;color:#e2ddd7;white-space:nowrap}
.row .d b{font-size:25px;letter-spacing:-.01em}
.row .d span{font-size:21px;margin-top:-8px}
.bars{display:grid;grid-template-columns:auto 1fr auto;gap:19px 16px;align-items:center;font-size:24px;margin-top:10px}
.bars i{display:block;height:34px;background:#d6904f;border-radius:0 4px 4px 0}
.bars b{font-weight:600;white-space:nowrap}
.bars span{font-family:'Azeret Mono',monospace;font-size:23px;text-align:right}
.f{display:flex;flex-direction:column;gap:44px}
.f p{font-size:24px;color:#e2ddd7;line-height:1.2}
.f strong{display:flex;align-items:center;gap:18px;font-weight:600;font-size:46px;letter-spacing:-.02em;color:#f3c193;margin-top:12px;white-space:nowrap;line-height:1.12}
.f em{font-style:normal;display:inline-flex;flex-direction:column;align-items:center}
.f em u{text-decoration:none;border-bottom:4px solid #d6904f;padding:0 10px 5px}
.f em s{text-decoration:none;padding-top:6px}
`;

const DEFS = `<defs>
<linearGradient id="cu" x1="0.1" y1="0" x2="0.9" y2="1"><stop offset="0" stop-color="#f3c193"/><stop offset="0.45" stop-color="#d6904f"/><stop offset="1" stop-color="#a95a26"/></linearGradient>
<linearGradient id="al" x1="0.1" y1="0" x2="0.9" y2="1"><stop offset="0" stop-color="#f2f6fa"/><stop offset="0.45" stop-color="#bccbd9"/><stop offset="1" stop-color="#7f98b0"/></linearGradient>
</defs>`;
const METAL = { cu: { fill: 'url(#cu)', rim: '#6b3112', glint: '#ffe2c4' }, al: { fill: 'url(#al)', rim: '#36536f', glint: '#ffffff' } }; // DESIGN.md: Cut Copper and Cut Aluminum

/** One cut conductor at (x, y). */
function disc(x, y, r, metal = 'cu') {
  const m = METAL[metal];
  const d = 2 * r;
  return `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${r.toFixed(2)}" fill="${m.fill}" stroke="${d > 6 ? m.rim : 'none'}" stroke-width=".9"/>${
    d > 14 ? `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${(r - 2.2).toFixed(2)}" fill="none" stroke="${m.glint}" stroke-opacity=".55"/>` : ''
  }`;
}
const inches = (size) => {
  const c = conductor(size);
  if (!c) throw new Error(`no conductor ${size}`);
  return c.diameterMm / 25.4;
};
function discSvg(size, metal, pxPerIn) {
  const r = (inches(size) * pxPerIn) / 2;
  const s = 2 * r + 2;
  return `<svg width="${s.toFixed(2)}" height="${s.toFixed(2)}" viewBox="0 0 ${s.toFixed(2)} ${s.toFixed(2)}">${DEFS}${disc(s / 2, s / 2, r, metal)}</svg>`;
}

// ── The panel's drawings ─────────────────────────────────────────────────────────────────────────────────────────

/** The copper spiral of the AWG page (src/components/look/CopperSpiral.tsx): every gauge, 4/0 to 40, at one scale. */
function spiral(pxPerIn, named = true) {
  const q = 1 / AWG_DEFINITION.ratio;
  const step = Math.PI / 4;
  const reach = (1 + q) / Math.sqrt(1 + q * q - 2 * q * Math.cos(step));
  const raw = AWG_TABLE.map((r, i) => {
    const radius = (r.diameter_in * pxPerIn) / 2;
    const a = (150 * Math.PI) / 180 + i * step;
    return { key: sizeKeyFromAwgName(r.awg), x: reach * radius * Math.cos(a), y: reach * radius * Math.sin(a), radius };
  });
  const minX = Math.min(...raw.map((d) => d.x - d.radius)) - 2;
  const minY = Math.min(...raw.map((d) => d.y - d.radius)) - 2;
  const w = Math.ceil(Math.max(...raw.map((d) => d.x + d.radius)) - minX + 2);
  const h = Math.ceil(Math.max(...raw.map((d) => d.y + d.radius)) - minY + 2);
  const marks = raw.map((d) => {
    const x = d.x - minX;
    const y = d.y - minY;
    const size = Math.max(13, Math.min(38, 0.72 * d.radius));
    const label = named && 2 * d.radius >= 21 ? `<text x="${x}" y="${y + size * 0.36}" text-anchor="middle" font-weight="700" font-size="${size}" fill="#2a1205">${d.key}</text>` : '';
    return disc(x, y, d.radius) + label;
  });
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" font-family="Archivo">${DEFS}${marks.join('')}</svg>`;
}

function discs(art) {
  const room = 528; // the panel's inner width
  if (art.discs.length <= 2) {
    // a pair: as large as the panel takes, both at one scale
    const total = art.discs.reduce((s, d) => s + inches(d.size), 0);
    const scale = Math.min((room - 30) / total, 290 / Math.max(...art.discs.map((d) => inches(d.size))));
    return `<div class="pair">${art.discs
      .map((d) => `<div class="d">${discSvg(d.size, d.metal, scale)}<div style="text-align:center"><b>${esc(d.label)}</b><br><span>${esc(d.note ?? '')}</span></div></div>`)
      .join('')}</div>`;
  }
  // a row on one line: the scale leaves each small wire room for its label
  const gap = 20;
  const label = 56;
  let scale = 900;
  const width = (s) => art.discs.reduce((sum, d) => sum + Math.max(label, inches(d.size) * s), 0) + gap * (art.discs.length - 1);
  while (width(scale) > room && scale > 60) scale -= 2;
  scale = Math.min(scale, 230 / Math.max(...art.discs.map((d) => inches(d.size))));
  return `<div class="discs row">${art.discs
    .map((d) => `<div class="d" style="min-width:${label}px">${discSvg(d.size, d.metal, scale)}<b>${esc(d.label)}</b><span>${esc(d.note ?? '')}</span></div>`)
    .join('')}</div>`;
}

/** Equal circles inside a ring whose areas are exactly the fill percent. */
function raceway(art, R = 178) {
  const r = R * Math.sqrt(art.fillPercent / 100 / art.wires);
  const S = 2 * R + 24;
  const c = S / 2;
  // one in the middle and the rest around it, resting low as wires do
  const placed = [];
  const ring = art.wires - 1;
  const orbit = Math.max(2 * r * 1.03, (r * 1.03) / Math.sin(Math.PI / ring));
  const drop = Math.max(0, R - orbit - r - 6) * 0.72;
  placed.push([c, c + drop]);
  for (let i = 0; i < ring; i++) {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / ring;
    placed.push([c + orbit * Math.cos(a), c + drop + orbit * Math.sin(a)]);
  }
  const wires = placed.map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(r - 1.5).toFixed(1)}" fill="#3a3835" stroke="#fff" stroke-width="3"/>${disc(x, y, r * 0.62)}`);
  return `<svg width="${S}" height="${S}" viewBox="0 0 ${S} ${S}">${DEFS}<circle cx="${c}" cy="${c}" r="${R + 5}" fill="none" stroke="#fff" stroke-width="10"/>${wires.join('')}</svg>`;
}

/** A conduit cut across with wires at rest in it, as the calculator draws them. */
function pulled(art, R = 182) {
  const k = R / (art.inside / 2);
  const kinds = art.wires.flatMap((w) => Array.from({ length: w.n }, () => w));
  const placed = pile(kinds.map((w) => (w.od / 2) * k), R);
  if (!placed) throw new Error('the pull does not lie in its conduit');
  const S = 2 * R + 28;
  const c = S / 2;
  const wires = placed.map((p, i) => `<circle cx="${(c + p.x).toFixed(1)}" cy="${(c + p.y).toFixed(1)}" r="${(p.r - 1.5).toFixed(1)}" fill="#3a3835" stroke="#fff" stroke-width="3"/>${disc(c + p.x, c + p.y, (kinds[i].cu / 2) * k)}`);
  return `<svg width="${S}" height="${S}" viewBox="0 0 ${S} ${S}">${DEFS}<circle cx="${c}" cy="${c}" r="${R + 6}" fill="none" stroke="#fff" stroke-width="12"/>${wires.join('')}</svg>`;
}

/** A cable cut across: insulated conductors around the bare ground, the metal to one scale, the insulation not. */
function cable(art) {
  const scale = 480;
  const skin = 13;
  const rs = art.insulated.map((s) => (inches(s) * scale) / 2);
  const g = (inches(art.bare) * scale) / 2;
  const big = Math.max(...rs) + skin;
  const jacket = 11;
  // four round strands in a square: the ground takes the lower right place
  const spots = [
    [-big, -big],
    [big, -big],
    [-big, big],
  ];
  const R = big * Math.SQRT2 + big + jacket + 2;
  const S = 2 * R + 8;
  const c = S / 2;
  const parts = [`<circle cx="${c}" cy="${c}" r="${R - jacket / 2}" fill="#1f1e1c" stroke="#8f877f" stroke-width="${jacket}"/>`];
  rs.forEach((r, i) => {
    const [x, y] = [c + spots[i][0], c + spots[i][1]];
    parts.push(`<circle cx="${x}" cy="${y}" r="${r + skin - 1}" fill="#050505" stroke="#57514c" stroke-width="2"/>${disc(x, y, r, 'al')}`);
  });
  parts.push(disc(c + big, c + big, g, 'al'));
  return `<svg width="${S.toFixed(0)}" height="${S.toFixed(0)}" viewBox="0 0 ${S.toFixed(1)} ${S.toFixed(1)}">${DEFS}${parts.join('')}</svg>`;
}

function bars(art) {
  const max = Math.max(...art.rows.map((r) => r.value));
  return `<h2>${esc(art.title)}</h2><div class="bars">${art.rows
    .map((r) => `<b>${esc(r.label)}</b><i style="width:${((100 * r.value) / max).toFixed(2)}%"></i><span>${esc(r.text)}</span>`)
    .join('')}</div>`;
}

/** Resistance against gauge, log scale: a straight line, with the value at a few gauges. */
function gaugeLine(art) {
  const W = 528;
  const H = 420;
  const left = 58;
  const right = 18;
  const top = 40;
  const bottom = 44;
  const logs = art.points.map((p) => Math.log10(p.value));
  const lo = Math.floor(Math.min(...logs));
  const hi = Math.ceil(Math.max(...logs) - 0.1);
  const x = (i) => left + (i * (W - left - right)) / (art.points.length - 1);
  const y = (v) => top + ((hi - Math.log10(v)) * (H - top - bottom)) / (hi - lo);
  const parts = [];
  for (let e = lo; e <= hi; e++) {
    const v = 10 ** e;
    parts.push(`<line x1="${left}" x2="${W - right}" y1="${y(v)}" y2="${y(v)}" stroke="#3a3835" stroke-width="1.5"/>`);
    parts.push(`<text x="${left - 12}" y="${y(v) + 6}" text-anchor="end" fill="#cfc8c1" font-size="19">${v >= 1 ? v : v.toFixed(-e)}</text>`);
  }
  art.points.forEach((p, i) => {
    if (['4/0', '1', '6', '10', '14', '18', '24', '30'].includes(p.label)) {
      parts.push(`<text x="${x(i)}" y="${H - 12}" text-anchor="middle" fill="#cfc8c1" font-size="19">${p.label}</text>`);
    }
  });
  const d = art.points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.value).toFixed(1)}`).join('');
  parts.push(`<path d="${d}" fill="none" stroke="#d6904f" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>`);
  for (const key of ['4/0', '14', '30']) {
    const i = art.points.findIndex((p) => p.label === key);
    const p = art.points[i];
    const anchor = key === '30' ? 'end' : 'start';
    parts.push(`<circle cx="${x(i)}" cy="${y(p.value)}" r="8" fill="#f3c193" stroke="#111" stroke-width="3"/>`);
    parts.push(`<text x="${x(i) + (key === '30' ? 10 : 14)}" y="${y(p.value) + (key === '30' ? -18 : 24)}" text-anchor="${anchor}" fill="#fff" font-size="22" font-weight="600">${p.value} Ω</text>`);
  }
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Archivo">${parts.join('')}</svg>`;
}

/** Cable and conduit hanging under one ground line, each at its depth. */
function depths(art) {
  const W = 528;
  const perIn = 13;
  const ground = 74;
  const r = 15;
  const colW = W / art.items.length;
  const H = ground + Math.max(...art.items.map((i) => i.inches)) * perIn + 2 * r + 46;
  const parts = [`<rect x="0" y="${ground}" width="${W}" height="${H - ground}" fill="#24221f"/>`, `<rect x="0" y="${ground - 4}" width="${W}" height="4" fill="#fff"/>`];
  art.items.forEach((it, i) => {
    const x = (i + 0.5) * colW;
    const top = ground + it.inches * perIn;
    parts.push(`<text x="${x}" y="24" text-anchor="middle" fill="#fff" font-size="23" font-weight="700" letter-spacing="-.2">${esc(it.name[0])}</text>`);
    parts.push(`<text x="${x}" y="51" text-anchor="middle" fill="#cfc8c1" font-size="19" letter-spacing="-.2">${esc(it.name[1])}</text>`);
    parts.push(`<path d="M${x} ${ground}V${top}M${x - 9} ${top}H${x + 9}" stroke="#fff" stroke-width="2.4" fill="none"/>`);
    const cy = top + r + 1;
    if (it.pipe === 'cable') parts.push(`<rect x="${x - 17}" y="${top + 1}" width="34" height="20" rx="10" fill="#050505" stroke="#8f877f" stroke-width="2.5"/>${[-8, 0, 8].map((dx) => disc(x + dx, top + 11, 3.4)).join('')}`);
    else parts.push(`<circle cx="${x}" cy="${cy}" r="${r - 2}" fill="#111" stroke="${it.pipe === 'steel' ? '#fff' : '#a39b93'}" stroke-width="${it.pipe === 'steel' ? 4.5 : 3}"/>${[[-4.6, 4.2], [4.6, 4.2], [0, -4]].map(([dx, dy]) => disc(x + dx, cy + dy, 4.1)).join('')}`);
    const under = top + (it.pipe === 'cable' ? 22 : 2 * r) + 33;
    parts.push(`<text x="${x}" y="${under}" text-anchor="middle" fill="#fff" font-size="32" font-weight="800" letter-spacing="-.6">${it.inches} in</text>`);
  });
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Archivo">${DEFS}${parts.join('')}</svg>`;
}

/** The buried run of the burial guide without its words: the ground cut open, white on ink. */
function buriedRun(art) {
  const W = CARD.width;
  const perIn = 13;
  const grade = 214;
  const od = 24;
  const colW = W / art.places.length;
  const tone = { ink: '#fff', paper: '#111', steel: '#a39b93' };
  const attrs = (o) => Object.entries(o).filter(([, v]) => v !== undefined).map(([k, v]) => `${k}="${v}"`).join(' ');
  const shape = (s) => {
    const line = s.stroke ? { stroke: tone[s.stroke], 'stroke-width': s.w * 1.3, 'vector-effect': 'non-scaling-stroke' } : {};
    if ('r' in s) return `<circle ${attrs({ cx: s.cx, cy: s.cy, r: s.r, fill: tone[s.fill] })}/>`;
    if ('d' in s) return `<path ${attrs({ d: s.d, fill: s.fill ? tone[s.fill] : 'none', ...line })}/>`;
    return `<rect ${attrs({ x: s.x, y: s.y, width: s.width, height: s.height, fill: tone[s.fill], ...line })}/>`;
  };
  const ys = art.places.map((p) => grade + p.inches * perIn + od / 2);
  const rise = { x: colW * 0.36, y: grade - 46 };
  const d = runPath(rise, art.places.slice(1).map((_, i) => colW * (i + 1)), ys, W + 10, 26);
  const parts = [`<rect x="0" y="${grade}" width="${W}" height="${CARD.height - grade}" fill="#24221f"/>`];
  art.places.forEach((p, i) => {
    const x = i * colW;
    if (p.place === 'slab') parts.push(`<rect x="${x + 10}" y="${grade}" width="${colW - 20}" height="${4 * perIn}" fill="#57514c"/>`);
    if (p.place === 'dwelling-driveway' || p.place === 'street') parts.push(`<rect x="${x}" y="${grade}" width="${colW}" height="${p.place === 'street' ? 18 : 11}" fill="#8f877f"/>`);
    if (p.place === 'trench-concrete') parts.push(`<rect x="${x + 24}" y="${grade + p.inches * perIn - 2 * perIn}" width="${colW - 48}" height="${2 * perIn}" fill="#57514c"/>`);
    parts.push(`<g transform="translate(${x} ${grade}) scale(${colW / SCENE_WIDTH})" stroke-linecap="round" stroke-linejoin="round">${SCENES[p.place].map(shape).join('')}</g>`);
  });
  parts.push(`<rect x="0" y="${grade - 2}" width="${W}" height="4" fill="#fff"/>`);
  parts.push(`<rect x="${rise.x - 19}" y="${rise.y - 54}" width="38" height="56" fill="#111" stroke="#fff" stroke-width="3.4"/>`);
  for (const [color, w] of [['#cbc4bb', od], ['#111', od - 5], ['#d6904f', 9]]) parts.push(`<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linejoin="round"/>`);
  return `<svg width="${W}" height="${CARD.height}" viewBox="0 0 ${W} ${CARD.height}">${parts.join('')}</svg>`;
}

// Wires in their insulation (WSZ-057): the color guide's drawings, white on ink

/** One hanging or bent wire along a path that ends in a vertical piece at (x, end): insulation, its cut, copper under it. */
function strand({ d, x, end, tip, wire, copper, ins, onInk = true }) {
  const t = INSULATION[ins];
  const rim = onInk ? t.rimOnInk : t.rim;
  const line = (path, color, width) => `<path d="${path}" fill="none" stroke="${color}" stroke-width="${width.toFixed(2)}"/>`;
  if (ins === 'bare') {
    const down = `${d.slice(0, d.lastIndexOf('V'))}V${end + tip}`;
    return line(down, onInk ? COPPER.dark : COPPER.rim, copper + 2) + line(down, COPPER.mid, copper) + line(down, COPPER.light, copper * 0.28);
  }
  return (
    line(d, rim, wire + 2.4) +
    line(d, t.fill, wire) +
    (t.stripe ? line(d, t.stripe, wire * 0.36) : '') +
    `<rect x="${(x - copper / 2).toFixed(2)}" y="${end}" width="${copper.toFixed(2)}" height="${tip}" rx="${(copper * 0.16).toFixed(2)}" fill="url(#side)"/>` +
    `<rect x="${(x - wire / 2 - 1.2).toFixed(2)}" y="${end - 0.8}" width="${(wire + 2.4).toFixed(2)}" height="1.6" fill="${rim}"/>`
  );
}
const SIDE = `<defs><linearGradient id="side" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="${COPPER.light}"/><stop offset="0.45" stop-color="${COPPER.mid}"/><stop offset="1" stop-color="${COPPER.dark}"/></linearGradient></defs>`;

/** The wires led out of a conduit and dressed at right angles; the conduit cut open in the panel's upper edge. */
function fanDrawing(a, s) {
  const n = a.wires.length;
  const wire = a.dims.wireIn * s.perIn;
  const copper = a.dims.copperIn * s.perIn;
  const [od, id] = [a.dims.outsideIn * s.perIn, a.dims.insideIn * s.perIn];
  const strands = fanStrands(s, a.dims, n);
  const order = a.wires.map((_, i) => i).sort((p, q) => Math.min(p, n - 1 - p) - Math.min(q, n - 1 - q));
  const wall = (od - id) / 2;
  const mid = s.width / 2;
  return (
    order.map((i) => strand({ d: strands[i].d, x: strands[i].x, end: s.end, tip: s.tip, wire, copper, ins: a.wires[i].ins })).join('') +
    [-1, 1].map((side) => `<rect x="${(mid + (side * (od + id)) / 4 - wall / 2).toFixed(2)}" y="0" width="${wall.toFixed(2)}" height="${s.mouth}" fill="#cbc4bb"/>`).join('') +
    `<rect x="0" y="${s.mouth - 1.5}" width="${(mid - od / 2).toFixed(2)}" height="3" fill="#fff"/><rect x="${(mid + od / 2).toFixed(2)}" y="${s.mouth - 1.5}" width="${(mid - od / 2).toFixed(2)}" height="3" fill="#fff"/>` +
    [-1, 1].map((side) => `<rect x="${(mid + side * (od / 2 + 4) - s.nut / 2).toFixed(2)}" y="${s.mouth}" width="${s.nut}" height="${(s.nut / 3).toFixed(1)}" rx="1" fill="#cbc4bb"/>`).join('')
  );
}

/** The chart's panel: twelve named wires and what each group of them does. */
function fan(a) {
  const s = { width: 528, pad: 0, perIn: 146, mouth: 34, bend: 25, gap: 4, end: 292, tip: 32, nut: 22 };
  const strands = fanStrands(s, a.dims, a.wires.length);
  const column = s.width / a.wires.length;
  const names = s.end + s.tip + 18;
  const base = names + 180;
  const labels = a.wires.map((w, i) => `<text transform="translate(${strands[i].x - 7} ${names}) rotate(90)" fill="#fff" font-size="21" font-weight="600" letter-spacing="-.2">${esc(w.name)}</text>`);
  let from = 0;
  const jobs = a.jobs.map((j) => {
    const [x0, x1] = [from * column + 5, (from + j.n) * column - 5];
    from += j.n;
    return `<rect x="${x0}" y="${base}" width="${x1 - x0}" height="3" fill="#d6904f"/><text x="${(x0 + x1) / 2}" y="${base + 32}" text-anchor="middle" fill="#fff" font-size="25" font-weight="800" letter-spacing="-.5">${esc(j.name)}</text>`;
  });
  const H = base + 42;
  return `<svg width="${s.width}" height="${H}" viewBox="0 0 ${s.width} ${H}" font-family="Archivo">${SIDE}${fanDrawing(a, s)}${labels.join('')}${jobs.join('')}</svg>`;
}

/** The same without a word, for the page's sharing tags. */
function fanCard(a) {
  const s = { width: CARD.width, pad: 26, perIn: 246, mouth: 66, bend: 44, gap: 8, end: 492, tip: 60, nut: 38 };
  return `<svg width="${CARD.width}" height="${CARD.height}" viewBox="0 0 ${CARD.width} ${CARD.height}">${SIDE}${fanDrawing(a, s)}</svg>`;
}

/** Bundles of straight wires hanging from one line, a letter under each. */
function bundles(a) {
  const W = 528;
  const perIn = 226;
  const wire = a.dims.wireIn * perIn;
  const copper = a.dims.copperIn * perIn;
  const top = 48;
  const end = 318;
  const tip = 40;
  const H = end + tip + 46;
  const gap = 40;
  const room = (W - gap * (a.bundles.length - 1)) / a.bundles.length;
  const parts = a.bundles.map((b, k) => {
    const left = k * (room + gap);
    const column = room / b.wires.length;
    const hang = b.wires.map((w, i) => {
      const x = left + (i + 0.5) * column;
      return (
        strand({ d: `M${x} ${top}V${end}`, x, end, tip, wire, copper, ins: w.ins }) +
        `<text x="${x}" y="${H - 12}" text-anchor="middle" fill="#fff" font-size="26" font-weight="800">${esc(w.label)}</text>`
      );
    });
    return `<text x="${left}" y="27" fill="#fff" font-size="30" font-weight="800" letter-spacing="-.6">${esc(b.name)}</text>${hang.join('')}<rect x="${left}" y="${top - 3}" width="${room}" height="4" fill="#fff"/>`;
  });
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Archivo">${SIDE}${parts.join('')}</svg>`;
}

/** Cables with the jacket cut back over the wires in them, in two rows. */
function jackets(a) {
  const W = 528;
  const perIn = 152;
  const cut = 98;
  const end = 158;
  const tip = 26;
  const rowH = end + tip + 60;
  const rows = [a.cables.slice(0, 4), a.cables.slice(4)];
  const parts = rows.flatMap((row, r) =>
    row.map((c, i) => {
      const column = W / rows[0].length;
      const cx = (i + 0.5) * column;
      const y = r * rowH;
      const across = c.wires.map((w) => (w === 'bare' ? c.groundIn : c.wireIn) * perIn);
      const total = across.reduce((x, w) => x + w, 0);
      const between = c.wires.length - 1;
      const gap = Math.min(10, (column - 8 - total) / between);
      const inner = (c.widthIn * perIn - 8 - total) / between;
      let left = cx - (total + gap * between) / 2;
      let inside = cx - (total + inner * between) / 2;
      const wires = c.wires.map((w, k) => {
        const x = left + across[k] / 2;
        const x0 = inside + across[k] / 2;
        left += across[k] + gap;
        inside += across[k] + inner;
        const d = `M${x0.toFixed(2)} ${y + cut - 4}C${x0.toFixed(2)} ${y + cut + 16} ${x.toFixed(2)} ${y + cut + 12} ${x.toFixed(2)} ${y + cut + 34}V${y + end}`;
        return strand({ d, x, end: y + end, tip, wire: c.wireIn * perIn, copper: (w === 'bare' ? c.groundIn : c.copperIn) * perIn, ins: w });
      });
      const t = INSULATION[c.jacket];
      const w = c.widthIn * perIn;
      return (
        wires.join('') +
        `<path d="M${(cx - w / 2).toFixed(2)} ${y}V${y + cut - 6}a6 6 0 0 0 6 6h${(w - 12).toFixed(2)}a6 6 0 0 0 6 -6V${y}" fill="${t.fill}" stroke="${t.rimOnInk}" stroke-width="2"/>` +
        `<text x="${cx}" y="${y + end + tip + 32}" text-anchor="middle" fill="#fff" font-size="27" font-weight="800" letter-spacing="-.5">${esc(c.name)}</text>`
      );
    }),
  );
  return `<svg width="${W}" height="${2 * rowH - 18}" viewBox="0 0 ${W} ${2 * rowH - 18}" font-family="Archivo">${SIDE}${parts.join('')}</svg>`;
}

/** The practice test's panel (src/components/look/BreakerPanel.tsx) on white: a topic on every breaker, or nothing written on it. */
function breakerPanel({ n, tripped, names, main }, width) {
  const H = panelHeight(n);
  const h = panelRowHeight(n);
  const { width: W, out } = PANEL;
  const top = out + PANEL.main;
  const ink = '#111111';
  const feed = [-19, 19].map((dx, k) => {
    const c = INSULATION[k ? 'red' : 'black'];
    return `<path d="M${W / 2 + dx} 0V46" stroke="${c.rim}" stroke-width="13.6"/><path d="M${W / 2 + dx} 0V46" stroke="${c.fill}" stroke-width="12"/>`;
  });
  const wires = panelWires(n).map((w, i) => {
    const d = names ? w.d : w.d.replace(/^M[\d.]+/, 'M57'); // up to the breaker where no number stands between them
    const c = INSULATION[w.tone];
    const line = (color, sw) => `<path d="${d}" stroke="${color}" stroke-width="${sw}"/>`;
    return `<g${w.right ? ` transform="matrix(-1 0 0 1 ${W} 0)"` : ''}>${i === tripped ? line('#8f877f', w.width + 1.4) + line('#fff', w.width - 1) : line(c.rim, w.width + 1.6) + line(c.fill, w.width)}</g>`;
  });
  const breakers = Array.from({ length: n }, (_, i) => {
    const right = i % 2 === 1;
    const y = top + Math.floor(i / 2) * h;
    const [x, tall] = [right ? 182 : 56, h - 6];
    const off = i === tripped;
    const box = right ? x + 5 : x + 122 - 27;
    const lever = off ? 7 : 1.5 + (right ? 0 : 11);
    const name = names
      ? `<text x="${right ? x + 115 : x + 7}" y="${y + h / 2 + 5}" text-anchor="${right ? 'end' : 'start'}" fill="${off ? ink : '#fff'}" font-size="14.5" font-weight="600" letter-spacing="-.15">${esc(names[i])}</text><text x="${right ? 313.5 : 46.5}" y="${y + h / 2 + 5}" text-anchor="middle" fill="${ink}" font-size="13.5" font-weight="700">${i + 1}</text>`
      : '';
    return `<rect x="${x + (off ? 1.25 : 0)}" y="${y + 3 + (off ? 1.25 : 0)}" width="${122 - (off ? 2.5 : 0)}" height="${tall - (off ? 2.5 : 0)}" fill="${off ? '#fff' : ink}" stroke="${off ? ink : 'none'}" stroke-width="2.5"/><rect x="${box + 0.75}" y="${y + h / 2 - 10.25}" width="20.5" height="20.5" fill="none" stroke="${off ? ink : '#fff'}" stroke-width="1.5"/><rect x="${box + lever}" y="${y + h / 2 - 9.5}" width="8" height="19" fill="${off ? ink : '#fff'}"/>${name}`;
  });
  // the main breaker carries the score, or its own handle, up for on
  const middle = names
    ? `<text x="${W / 2}" y="78" text-anchor="middle" fill="#fff" font-size="18" font-weight="800" letter-spacing="-.2">${esc(main)}</text>`
    : `<rect x="${W / 2 - 13}" y="54" width="26" height="36" fill="none" stroke="#fff" stroke-width="1.5"/><rect x="${W / 2 - 11.5}" y="55.5" width="23" height="13" fill="#fff"/>`;
  return `<svg width="${width}" height="${((width * H) / W).toFixed(1)}" viewBox="0 0 ${W} ${H}" font-family="Archivo"><rect width="${W}" height="${H}" fill="#fff"/><g fill="none">${feed.join('')}${wires.join('')}<path d="M1 ${out}H${W - 1}V${H - out}H1Z" stroke="${ink}" stroke-width="2"/></g><rect x="${W / 2 - 80}" y="45" width="160" height="54" fill="${ink}"/>${middle}${breakers.join('')}</svg>`;
}

/** Pieces of wire, or of cable in its jacket, set before a cell's words. */
function pieces(cell, h) {
  const piece = (ins) => {
    const t = INSULATION[ins];
    const [w, tip] = cell.jacket ? [46, 0] : [33, 14];
    const bare = ins === 'bare';
    return `<svg width="${w + tip + 2}" height="${h + 2}" viewBox="-1 -1 ${w + tip + 2} ${h + 2}">${
      cell.jacket ? '' : `<rect x="${bare ? 0 : w - 2}" y="${h * 0.19}" width="${bare ? w + tip : tip + 2}" height="${h * 0.62}" rx="1.5" fill="${COPPER.mid}" stroke="${COPPER.rim}"/><rect x="${bare ? 1 : w}" y="${h * 0.32}" width="${bare ? w + tip - 2 : tip - 2}" height="${h * 0.16}" fill="${COPPER.light}"/>`
    }${bare ? '' : `<rect x="0" y="0" width="${w}" height="${h}" rx="${cell.jacket ? 5 : 1.5}" fill="${t.fill}" stroke="${t.rim}" stroke-width="1.6"/>`}${t.stripe ? `<rect x="1" y="${h * 0.34}" width="${w - 2}" height="${h * 0.32}" fill="${t.stripe}"/>` : ''}</svg>`;
  };
  return `<i>${cell.ins.map(piece).join('')}</i>`;
}

function art(a, table) {
  switch (a.kind) {
    case 'fan':
      return `${fan(a)}<p class="cap">${prose(a.caption)}</p>`;
    case 'bundles':
      return `${bundles(a)}<p class="cap">${prose(a.caption)}</p>`;
    case 'jackets':
      return `${jackets(a)}<p class="cap">${prose(a.caption)}</p>`;
    case 'panel':
      return `${breakerPanel({ n: a.breakers.length, tripped: a.tripped, names: a.breakers, main: a.main }, 528)}<p class="cap">${prose(a.caption)}</p>`;
    case 'spiral':
      return spiral(432);
    case 'discs':
      return `${discs(a)}<p class="cap">${prose(a.caption)}</p>`;
    case 'raceway':
      return `${raceway(a)}<p class="cap">${prose(a.caption)}</p>`;
    case 'pull':
      return `${pulled(a)}<p class="cap">${prose(a.caption)}</p>`;
    case 'cable':
      return `${cable(a)}<p class="cap">${prose(a.caption)}</p>`;
    case 'depths':
      return `${depths(a)}<p class="cap">${prose(a.caption)}</p>`;
    case 'bars':
      return bars(a);
    case 'gauge-line':
      return `${gaugeLine(a)}<p class="cap">${prose(a.caption)}</p>`;
    case 'formulas':
      return `<div class="f">${a.items.map((i) => `<p>${esc(i.name)}<strong>A = <em><u>${esc(i.top)}</u><s>${esc(i.bottom)}</s></em></strong></p>`).join('')}</div><p class="cap" style="margin-top:44px;font-size:24px">${prose(a.example)}</p>`;
    case 'table':
      return table(a.table, 0);
    default:
      throw new Error(`no drawing for ${a.kind}`);
  }
}

// ── Tables ───────────────────────────────────────────────────────────────────────────────────────────────────────

function table(t, fontPx) {
  const grouped = t.columns.some((c) => c.group);
  const groups = [];
  t.columns.forEach((c, i) => {
    const last = groups[groups.length - 1];
    if (c.group && last && last.group === c.group) last.span++;
    else groups.push({ group: c.group ?? null, span: 1, column: c, i });
  });
  const cls = (c, i) => (c.words ? 'w' : c.strong ? 's' : i === 0 ? 'k' : c.names ? 'k n' : '');
  const label = (c) => esc(c.label).replace('\n', '<br>');
  const share = t.columns.reduce((s, c) => s + (c.w ?? 1), 0);
  const cols = `<colgroup>${t.columns.map((c) => `<col style="width:${((100 * (c.w ?? 1)) / share).toFixed(3)}%">`).join('')}</colgroup>`;
  const head = grouped
    ? `<tr>${groups.map((g) => (g.group ? `<th class="g" colspan="${g.span}">${esc(g.group)}</th>` : `<th class="${cls(g.column, g.i)}" rowspan="2">${label(g.column)}</th>`)).join('')}</tr><tr>${t.columns
        .map((c, i) => (c.group ? `<th class="${cls(c, i)}">${label(c)}</th>` : ''))
        .join('')}</tr>`
    : `<tr>${t.columns.map((c, i) => `<th class="${cls(c, i)}">${label(c)}</th>`).join('')}</tr>`;
  // cells with a drawn wire: the discs stand on one axis and the figures end on another
  const drawn = t.columns.map((_, i) => {
    const cells = t.rows.map((r) => r[i]).filter((c) => c && typeof c === 'object' && c.d);
    return cells.length ? { disc: Math.max(...cells.map((c) => inches(c.d) * t.pxPerIn)) + 2, chars: Math.max(...cells.map((c) => c.t.length)) } : null;
  });
  const cell = (c, i) => {
    const col = t.columns[i];
    if (c === null) return `<td class="${cls(col, i)}"><span class="none">–</span></td>`;
    if (c.mark) return `<td class="${cls(col, i)} m"><b>${esc(c.t)}</b></td>`;
    if (c.ins) return `<td class="${cls(col, i)}"><span class="p${c.ins.length > 2 ? ' o' : ''}">${pieces(c, Math.round((fontPx ?? 24) * 0.72))}<span>${esc(c.t)}</span></span></td>`;
    const text = typeof c === 'string' ? c : c.t;
    const inner =
      typeof c === 'string' || c.v
        ? esc(text)
        : `<span class="c"><i style="width:${drawn[i].disc.toFixed(1)}px">${discSvg(c.d, c.metal ?? 'cu', t.pxPerIn)}</i><span style="min-width:${drawn[i].chars}ch">${esc(text)}</span></span>`;
    return `<td class="${cls(col, i)}">${inner}</td>`;
  };
  const five = (k) => !t.groups && (k + 1) % 5 === 0 && k + 1 < t.rows.length && t.rows.length > 7;
  const group = (k) => (t.groups ?? []).filter((g) => g.at === k).map((g) => `<tr class="group"><td colspan="${t.columns.length}">${esc(g.title)}</td></tr>`).join('');
  const body = t.rows.map((r, k) => `${group(k)}<tr class="${five(k) ? 'five' : ''}">${r.map(cell).join('')}</tr>`).join('');
  return `${t.title ? `<h2>${esc(t.title)}</h2>` : ''}<table${fontPx ? ` style="font-size:${fontPx}px"` : ''}>${cols}<thead>${head}</thead><tbody>${body}</tbody></table>`;
}

/** A page's drawing alone on ink: a pair or a row of wires standing on one line, the spiral, or the conduit. */
function drawingHtml(a) {
  let inner;
  if (a.kind === 'run') return cardHtml(buriedRun(a));
  if (a.kind === 'fan') return cardHtml(fanCard(a));
  // the panel through the whole height of the card, its rows in the middle
  if (a.kind === 'panel') return cardHtml(`<div style="flex:1;display:flex;align-items:center;justify-content:center;overflow:hidden">${breakerPanel({ n: a.breakers, tripped: a.tripped }, 700)}</div>`);
  if (a.kind === 'spiral') inner = spiral(478, false);
  else if (a.kind === 'raceway') inner = raceway(a, 236);
  else if (a.kind === 'pull') inner = pulled(a, 236);
  else {
    const choice = a.wires.some((w) => w.metal === 'al'); // copper or aluminum, and the ground wire: together in the middle
    const [gap, room, tallest] = choice ? [46, 740, 370] : [44, 1000, 320];
    const across = a.wires.map((w) => inches(w.size));
    const scale = Math.min((room - gap * (across.length - 1)) / across.reduce((s, d) => s + d, 0), tallest / Math.max(...across));
    inner = `<div style="display:flex;align-items:flex-end;gap:${gap}px">${a.wires.map((w) => discSvg(w.size, w.metal, scale)).join('')}</div>`;
  }
  return cardHtml(`<div style="flex:1;display:flex;align-items:center;justify-content:center">${inner}</div>`);
}

const cardHtml = (inner) => `<!doctype html><html lang="en"><meta charset="utf-8"><style>${CSS}
body{width:${CARD.width}px;height:${CARD.height}px;background:#111;color:#fff;display:flex}</style><body>${inner}</body></html>`;

/** The card of every page without a drawing of its own. */
const siteCardHtml = () =>
  cardHtml(`<div style="flex:1;display:flex;align-items:center;justify-content:space-between;padding:0 62px 0 72px">
<div><p style="font-weight:800;font-size:108px;letter-spacing:-.045em;line-height:1">WireSizes</p><p style="font-weight:500;font-size:36px;line-height:1.24;letter-spacing:-.01em;margin-top:22px;color:#e2ddd7">Wire size charts<br>and calculators</p></div>${spiral(418)}</div>`);

/** The figures' size from the room each row gets, between 20 and 30 px. */
function rowFont(tables) {
  const rows = tables.reduce((s, t) => s + t.rows.length + (t.groups?.length ?? 0), 0);
  const heads = tables.reduce((s, t) => s + (t.columns.some((c) => c.group) ? 84 : 46) + (t.title ? 40 : 0), 0) + 30 * (tables.length - 1);
  const rowH = (HEIGHT - 54 - 46 - 120 - heads) / rows;
  return { rowH, px: Math.max(20, Math.min(30, Math.floor(rowH * 0.58))) };
}

function pageHtml(p) {
  const { px } = rowFont(p.tables);
  const weight = (t) => t.rows.length + (t.columns.some((c) => c.group) ? 1.6 : 0.9) + (t.title ? 0.8 : 0);
  return `<!doctype html><html lang="en"><meta charset="utf-8"><title>${esc(p.id)}</title><style>${CSS}</style><body>
<div class="panel"><h1>${p.title.map((l) => `<span>${esc(l)}</span>`).join('')}</h1><p class="sub">${prose(p.sub)}</p><div class="art">${art(p.art, table)}</div><div class="brand">wiresizes.com</div></div>
<div class="main"><div class="tables">${p.tables.map((t) => `<div class="t" style="flex:${weight(t).toFixed(1)} 1 0">${table(t, Math.min(px, t.maxPx ?? px))}</div>`).join('')}</div>
<div class="foot">${p.notes.map((n) => `<p>${prose(n)}</p>`).join('')}<p class="src">Source: ${prose(pictureSources(p))}.</p></div></div></body></html>`;
}

for (const dir of [OUT, DRAWINGS, join(SITE_CARD, '..')]) mkdirSync(dir, { recursive: true });
if (htmlDir) mkdirSync(htmlDir, { recursive: true });
let manifest = {};
try {
  manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'));
} catch {
  // the first run writes it
}

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome',
  headless: true,
  args: ['--no-sandbox', '--disable-gpu', '--font-render-hinting=none'],
});
const page = await browser.newPage();
await page.setViewport({ width: WIDTH, height: HEIGHT, deviceScaleFactor: 1 });
async function photograph(width, height) {
  const shot = await page.screenshot({ type: 'png', clip: { x: 0, y: 0, width, height } });
  return sharp(shot).png({ palette: true, colours: 192, dither: 0.6, compressionLevel: 9, effort: 10 }).toBuffer();
}
let failed = 0;
for (const p of CHART_PICTURES) {
  if (only.length && !only.includes(p.id)) continue;
  const html = pageHtml(p);
  if (htmlDir) writeFileSync(join(htmlDir, `${p.id}.html`), html);
  await page.setContent(html, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  // the title as large as its longest line allows; then anything cut off or spilling over is an error
  const problems = await page.evaluate(() => {
    const h1 = document.querySelector('h1');
    const room = 534;
    let size = 112;
    const widest = () => Math.max(...[...h1.children].map((s) => { const r = document.createRange(); r.selectNodeContents(s); return r.getBoundingClientRect().width; }));
    while (widest() > room && size > 60) { size -= 1; h1.style.fontSize = `${size}px`; }
    const out = [];
    const panel = document.querySelector('.panel');
    const main = document.querySelector('.main');
    const artBox = document.querySelector('.art');
    if (artBox.scrollHeight > artBox.clientHeight + 1) out.push(`the drawing is ${artBox.scrollHeight - artBox.clientHeight} px too tall`);
    for (const el of artBox.querySelectorAll('svg,table,.discs,.pair,.f strong,h2')) if (el.getBoundingClientRect().right > panel.getBoundingClientRect().right - 30) out.push(`${el.tagName} reaches the panel's edge`);
    if (panel.scrollHeight > panel.clientHeight + 1) out.push('the panel overflows');
    if (main.scrollHeight > main.clientHeight + 1) out.push(`the table side is ${main.scrollHeight - main.clientHeight} px too tall`);
    const right = main.getBoundingClientRect().right + 1;
    for (const t of main.querySelectorAll('table')) if (t.getBoundingClientRect().right > right) out.push(`a table is ${Math.round(t.getBoundingClientRect().right - right)} px too wide`);
    for (const c of document.querySelectorAll('td,th')) {
      const r = document.createRange();
      r.selectNodeContents(c);
      const b = r.getBoundingClientRect();
      const box = c.getBoundingClientRect();
      if (b.width > 0 && (b.left < box.left - 0.5 || b.right > box.right + 0.5)) out.push(`"${c.textContent}" spills out of its cell`);
    }
    for (const t of main.querySelectorAll('.t')) if (t.scrollHeight > t.clientHeight + 1) out.push(`a table is ${t.scrollHeight - t.clientHeight} px taller than its place`);
    return { out, size };
  });
  const png = await photograph(WIDTH, HEIGHT);
  writeFileSync(join(OUT, `${p.id}.png`), png);
  manifest[p.id] = { route: p.route, width: WIDTH, height: HEIGHT, hash: pictureHash(p, pictureSources(p)), file: shortHash(png), values: pictureValues(p) };
  const drawing = pagePicture(p.route) === p ? pictureDrawing(p) : null;
  if (drawing) {
    const name = p.route.split('/').pop();
    await page.setViewport({ ...CARD, deviceScaleFactor: 1 });
    await page.setContent(drawingHtml(drawing.art), { waitUntil: 'load' });
    const card = await photograph(CARD.width, CARD.height);
    writeFileSync(join(DRAWINGS, `${name}.png`), card);
    manifest[p.id].drawing = { name, ...CARD, alt: drawing.alt, file: shortHash(card) };
    await page.setViewport({ width: WIDTH, height: HEIGHT, deviceScaleFactor: 1 });
  }
  if (problems.out.length) failed++;
  console.log(`${p.id}: ${Math.round(png.length / 1024)} KB, title ${problems.size} px${problems.out.length ? ` — ${problems.out.join('; ')}` : ''}`);
}
if (!only.length) {
  await page.setViewport({ ...CARD, deviceScaleFactor: 1 });
  await page.setContent(siteCardHtml(), { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  writeFileSync(SITE_CARD, await photograph(CARD.width, CARD.height));
}
await browser.close();

// the manifest in the module's order, without pictures that are gone; their files go too
const ordered = {};
for (const p of CHART_PICTURES) if (manifest[p.id]) ordered[p.id] = manifest[p.id];
writeFileSync(MANIFEST, `{\n${Object.entries(ordered).map(([id, m]) => `  ${JSON.stringify(id)}: ${JSON.stringify(m)}`).join(',\n')}\n}\n`);
const drawings = new Set(Object.values(ordered).flatMap((m) => (m.drawing ? [m.drawing.name] : [])));
for (const f of readdirSync(OUT)) if (f.endsWith('.png') && !ordered[f.replace(/\.png$/, '')]) unlinkSync(join(OUT, f));
for (const f of readdirSync(DRAWINGS)) if (f.endsWith('.png') && !drawings.has(f.replace(/\.png$/, ''))) unlinkSync(join(DRAWINGS, f));
if (failed) {
  console.error(`${failed} picture(s) do not fit; fix the texts or the layout`);
  process.exit(1);
}
