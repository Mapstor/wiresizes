// The H1 of a page in the look (D-33): the main line at the display size across the top, and an optional second line.
// The H1's text stays the page's title as written: `joiner` is what reads between the two lines (": " for a title
// with a colon, " " otherwise), and only its non-space part is hidden from view.
import { LOOK_H1, LOOK_H1_MAIN, LOOK_H1_SUB } from '@/components/look/styles';

/** "8 Gauge" and "40 Amp" stay on one line where the second line wraps on a phone. */
const bound = (text: string) => text.replace(/\d (?=(Gauge|Amp|AWG)\b)/g, (number) => `${number.trim()}\u00a0`);

export function PageTitle({ main, sub, joiner = ' ', src }: { main: string; sub?: string; joiner?: string; src?: string }) {
  const mark = joiner.trim();
  return (
    // src: the source of any number in the title (data-src, gate b)
    <h1 className={LOOK_H1} data-src={src}>
      <span className={LOOK_H1_MAIN}>
        {main}
        {sub && mark && <span className="sr-only">{mark}</span>}
      </span>
      {sub && (
        <>
          {' '}
          <span className={LOOK_H1_SUB}>{bound(sub)}</span>
        </>
      )}
    </h1>
  );
}
