// The sharing card of every page without a drawing of its own (WSZ-054): the site's name beside its copper spiral, drawn
// by scripts/render-chart-pictures.mjs into src/assets/site-card.png. 1200 × 630 px, the size Facebook, LinkedIn, Slack, X
// and iMessage show. Prerendered, so the file is read at build time only.
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export const alt = 'WireSizes: wire size charts and calculators, beside cut copper wires from 4/0 to 40 AWG drawn to one scale';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function OgImage() {
  const card = await readFile(join(process.cwd(), 'src', 'assets', 'site-card.png'));
  return new Response(new Uint8Array(card), { headers: { 'Content-Type': contentType } });
}
