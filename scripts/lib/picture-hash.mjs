// What a chart picture shows, as one hash (WSZ-054): its description without the words that stand only on the page, and
// the source line it prints. scripts/render-chart-pictures.mjs stores it with the drawn file; the test compares it, so a
// changed table or source text cannot leave an old picture behind.
import { createHash } from 'node:crypto';

export const shortHash = (data) => createHash('sha256').update(data).digest('hex').slice(0, 16);

export function pictureHash(picture, sourceLine) {
  const drawn = { ...picture };
  delete drawn.alt;
  delete drawn.name;
  delete drawn.route;
  delete drawn.wires;
  return shortHash(JSON.stringify({ ...drawn, sourceLine }));
}
