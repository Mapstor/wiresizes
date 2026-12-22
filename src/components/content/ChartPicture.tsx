// A page's chart as one picture to save or print (WSZ-054, D-58): the PNG scripts/render-chart-pictures.mjs draws from
// the same data as the page's tables. The table above it stays the readable version, on a phone above all; a tap opens
// the picture full size. The sources stand on the picture itself. A plain <img> with its size and alt text, so image
// search can read it, loaded when it comes near.
import { LOOK_LINK } from '@/components/look/styles';
import { chartPicture } from '@/lib/chart-pictures';
import { pictureFile } from '@/lib/page-picture';

export function ChartPicture({ id }: { id: string }) {
  const f = pictureFile(id);
  const { domains, name } = chartPicture(id);
  return (
    <figure data-chart-picture={id} className="space-y-3 pt-2">
      <a href={f.src} className="block">
        {/* eslint-disable-next-line @next/next/no-img-element -- a finished PNG with one address of its own; the optimizer would give it several */}
        <img src={f.src} width={f.width} height={f.height} alt={f.alt} loading="lazy" decoding="async" className="h-auto w-full border border-cut-rule" />
      </a>
      <figcaption className="max-w-[40rem] border-t-2 border-ink pt-3 text-[15px] leading-[1.55] text-cut-caption">
        <span data-src={domains[0]}>The {name} as one picture, sources included.</span>{' '}
        <a href={f.src} className={LOOK_LINK}>
          Open it full size
        </a>{' '}
        or{' '}
        <a href={f.src} download={`${id}.png`} className={LOOK_LINK}>
          save it
        </a>
        .
      </figcaption>
    </figure>
  );
}
