// The drawn files (WSZ-054): the chart pictures of a page and its drawing, with their sizes and words, from
// src/data/chart-pictures.json. Read by <ChartPicture>, the pages' sharing tags, their structured data and the sitemap.
import manifest from '../data/chart-pictures.json';
import { ORGANIZATION_REF } from './identity';
import { CHART_PICTURES, chartPicture } from './chart-pictures';

const ORIGIN = 'https://wiresizes.com';

interface DrawnFile {
  width: number;
  height: number;
  drawing?: { name: string; width: number; height: number; alt: string };
}
const FILES = manifest as unknown as Record<string, DrawnFile>;

export interface PictureFile {
  /** Site path and full address of the PNG. */
  src: string;
  url: string;
  width: number;
  height: number;
  alt: string;
}

function drawn(id: string): DrawnFile {
  const f = FILES[id];
  if (!f) throw new Error(`page picture: ${id} is not drawn yet; run npm run charts`);
  return f;
}

/** A chart picture: public/charts/<id>.png. */
export function pictureFile(id: string): PictureFile {
  const { width, height } = drawn(id);
  const src = `/charts/${id}.png`;
  return { src, url: `${ORIGIN}${src}`, width, height, alt: chartPicture(id).alt };
}

const picturesOf = (route: string) => CHART_PICTURES.filter((p) => p.route === route).map((p) => p.id);

/** The page's drawing, the wires alone without a word on them: public/drawings/<page>.png, or null. */
export function pageDrawing(route: string): PictureFile | null {
  const [first] = picturesOf(route);
  const d = first ? drawn(first).drawing : undefined;
  if (!d) return null;
  const src = `/drawings/${d.name}.png`;
  return { src, url: `${ORIGIN}${src}`, width: d.width, height: d.height, alt: d.alt };
}

/** openGraph.images and twitter.images: the page's drawing, or the card of the whole site (src/app/opengraph-image.tsx). */
export function shareImages(route: string): string[] | { url: string; width: number; height: number; alt: string }[] {
  const d = pageDrawing(route);
  return d ? [{ url: d.src, width: d.width, height: d.height, alt: d.alt }] : ['/opengraph-image'];
}

/** The page's chart pictures, full addresses, for its sitemap entry. */
export function pictureUrls(route: string): string[] {
  return picturesOf(route).map((id) => pictureFile(id).url);
}

const imageObject = (f: PictureFile) => ({
  '@type': 'ImageObject',
  '@id': `${f.url}#image`,
  url: f.url,
  contentUrl: f.url,
  width: f.width,
  height: f.height,
  caption: f.alt,
  creditText: 'wiresizes.com',
  creator: ORGANIZATION_REF,
});

/** For a page's structured data: the drawing as the image that stands for the page, and an entry for each chart picture. */
export function imageSchema(pageUrl: string) {
  const route = new URL(pageUrl).pathname;
  const drawing = pageDrawing(route);
  return {
    image: drawing ? imageObject(drawing) : null,
    page: {
      '@type': 'WebPage',
      '@id': pageUrl,
      ...(drawing ? { primaryImageOfPage: { '@id': `${drawing.url}#image` } } : {}),
    },
    charts: picturesOf(route).map((id) => imageObject(pictureFile(id))),
  };
}
