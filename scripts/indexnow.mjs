#!/usr/bin/env node
// IndexNow (WSZ-049): tells Bing, and the other engines behind api.indexnow.org, which pages changed, so they recrawl
// within hours instead of days. Bing's index is also what ChatGPT's search and DuckDuckGo read. Google does not use it.
//
// Run after a production deploy is live:
//   npm run indexnow                  pages whose sitemap date is within the last 2 days
//   npm run indexnow -- --since 2026-12-20
//   npm run indexnow -- --all         every sitemap page (first run, or after a big change)
//   npm run indexnow -- --urls https://wiresizes.com/a https://wiresizes.com/b
//   add --dry-run to print the list without sending it
//
// The key is public by design: IndexNow checks that https://<host>/<key>.txt holds it (public/<key>.txt). The script stops
// if the live site doesn't serve that file yet.

const HOST = 'wiresizes.com';
const ORIGIN = `https://${HOST}`;
const KEY = '84d25e99c04a03ed304ef6033c74ad17';
const ENDPOINT = 'https://api.indexnow.org/indexnow';

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const valueOf = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };

async function sitemapEntries() {
  const res = await fetch(`${ORIGIN}/sitemap.xml`, { headers: { 'User-Agent': 'WireSizes-IndexNow/1.0' } });
  if (!res.ok) throw new Error(`sitemap.xml answered ${res.status}`);
  const xml = await res.text();
  const out = [];
  for (const m of xml.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const loc = m[1].match(/<loc>([^<]+)<\/loc>/)?.[1]?.trim();
    const lastmod = m[1].match(/<lastmod>([^<]+)<\/lastmod>/)?.[1]?.trim() ?? '';
    if (loc && loc.startsWith(ORIGIN)) out.push({ loc, lastmod });
  }
  return out;
}

async function main() {
  const keyRes = await fetch(`${ORIGIN}/${KEY}.txt`);
  const served = keyRes.ok ? (await keyRes.text()).trim() : '';
  if (served !== KEY) {
    console.error(`STOP: ${ORIGIN}/${KEY}.txt does not serve the key yet (HTTP ${keyRes.status}). Deploy first.`);
    process.exit(2);
  }

  let urls;
  const i = args.indexOf('--urls');
  if (i >= 0) {
    urls = args.slice(i + 1).filter((a) => !a.startsWith('--'));
    const bad = urls.filter((u) => !u.startsWith(`${ORIGIN}/`) && u !== ORIGIN);
    if (bad.length) { console.error('STOP: not on this host:', bad.join(', ')); process.exit(2); }
  } else {
    const entries = await sitemapEntries();
    if (flag('--all')) {
      urls = entries.map((e) => e.loc);
    } else {
      const since = valueOf('--since') ?? new Date(Date.now() - 2 * 86400000).toISOString().slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(since)) { console.error('STOP: --since wants YYYY-MM-DD'); process.exit(2); }
      urls = entries.filter((e) => e.lastmod.slice(0, 10) >= since).map((e) => e.loc);
      console.log(`sitemap: ${entries.length} pages, ${urls.length} dated ${since} or later`);
    }
  }
  urls = [...new Set(urls)];
  if (!urls.length) { console.log('Nothing to submit.'); return; }
  if (urls.length > 10000) { console.error('STOP: IndexNow takes at most 10,000 URLs a request'); process.exit(2); }
  if (flag('--dry-run')) { console.log(urls.join('\n')); console.log(`dry run: ${urls.length} URLs, nothing sent`); return; }

  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `${ORIGIN}/${KEY}.txt`, urlList: urls }),
  });
  // 200 = received; 202 = received, key check pending; 4xx = refused (403 key not found, 422 URLs off-host, 429 too many).
  console.log(`IndexNow: ${urls.length} URLs sent, HTTP ${res.status}${res.ok ? '' : ' ' + (await res.text()).slice(0, 200)}`);
  if (!res.ok) process.exit(1);
}

main().catch((e) => { console.error('FAILED', e.message); process.exit(1); });
