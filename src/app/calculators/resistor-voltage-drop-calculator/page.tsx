import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { clsx } from 'clsx';
import Link from '@/components/look/SiteLink';
import { ResistorTool } from '@/components/calculators/ResistorTool';
import { Byline } from '@/components/content/Byline';
import { Figure } from '@/components/content/Figure';
import { Num } from '@/components/content/Num';
import { PracticeLink } from '@/components/content/PracticeLink';
import { SourceLine } from '@/components/content/SourceLine';
import { Sources } from '@/components/content/Sources';
import { Val } from '@/components/content/Val';
import { LookGuideBody } from '@/components/layout/LookGuideBody';
import { DroppingDrawing, ParallelDrawing } from '@/components/look/CircuitDrawings';
import { OnThisPage } from '@/components/look/OnThisPage';
import { PageTitle } from '@/components/look/PageTitle';
import {
  LOOK_BYLINE,
  LOOK_BYLINE_LINK,
  LOOK_H2 as H2,
  LOOK_H3 as H3,
  LOOK_LEAD,
  LOOK_LINK as LINK,
  LOOK_P as P,
  LOOK_PAGE,
  LOOK_PAIR as PAIR,
  LOOK_SOURCES_HEADING,
  LOOK_SOURCES_LIST,
  LOOK_SOURCES_NOTE,
  LOOK_SOURCES_SECTION,
} from '@/components/look/styles';
import { ArticleSchema } from '@/components/seo/ArticleSchema';
import { CombinedSchema } from '@/components/seo/CombinedSchema';
import { ENGINE_ID, siEntered, siValue } from '@/lib/calculations/resistor-circuits';
import type { Quantity } from '@/lib/calculations/resistor-circuits';
import { articleDates } from '@/lib/page-dates';
import { DIVIDER, LED, LOWER, METER, MISSING, MIXED, PARALLEL, SERIES, SINGLE } from '@/lib/resistor-page';
import { E12, E12_TOLERANCE_PCT, E24, E24_TOLERANCES_PCT, E_SERIES_DOMAIN } from '@/lib/verified/e-series';

// /calculators/resistor-voltage-drop-calculator (WSZ-053, moved from voltagedropcalculator.org: its resistor calculator and the
// articles on one resistor, series and parallel circuits, rebuilt as one page): the circuit drawn beside its fields, the steps
// by hand, series, parallel and mixed circuits, the divider, lowering a voltage, LEDs with the E24 values, and measuring.
// Worked numbers: src/lib/resistor-page.ts.
const ROUTE = '/calculators/resistor-voltage-drop-calculator';
const URL = `https://wiresizes.com${ROUTE}`;
const TITLE = 'Voltage Drop Across a Resistor: Calculator and Formula';
const DESCRIPTION =
  'Find the voltage drop across each resistor in a series or parallel circuit, with every step shown, or size the resistor that lowers a voltage or runs an LED.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: ROUTE },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    siteName: 'WireSizes.com',
    url: URL,
    title: TITLE,
    description: DESCRIPTION,
    images: ['/opengraph-image'],
  },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESCRIPTION },
};

const CALC = `calc:${ENGINE_ID}`;
const CIRCUITS = 'doe-electrical-science';
const METERS = 'doe-test-instruments';

const TOC: ([string, string] | [string, string, string])[] = [
  ['steps', 'Voltage drop across a resistor, step by step'],
  ['series', 'In a series circuit'],
  ['parallel', 'In a parallel circuit'],
  ['divider', 'Voltage divider'],
  ['lower', 'Lower a voltage with a resistor'],
  ['led', 'A resistor for an LED'],
  ['measure', 'Measure it with a multimeter'],
  ['faq', 'Questions'],
  ['sources', 'Sources'],
];

const articleData = { headline: 'Voltage Drop Across a Resistor', description: DESCRIPTION, url: URL, ...articleDates(ROUTE) };
const webAppData = { name: 'Resistor Voltage Drop Calculator', url: URL, description: DESCRIPTION };

/** Text beside a drawing from 1024 px. */
const BESIDE = 'grid gap-x-14 gap-y-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,23rem)]';

/** A formula that stays on one line. */
function Eq({ children }: { children: ReactNode }) {
  return <span className="whitespace-nowrap">{children}</span>;
}

/** A value given in an example, with every figure it has. */
function Given({ v, q }: { v: number; q: Quantity }) {
  const s = siEntered(v, q);
  return <Val v={s.v} unit={s.unit} src={CALC} format={s.format} />;
}

/** A value worked out, as the calculator shows it. */
function Found({ v, q }: { v: number; q: Quantity }) {
  const s = siValue(v, q);
  return <Val v={s.v} unit={s.unit} src={CALC} format={s.format} />;
}

function Step({ n, title, children }: { n: number; title: ReactNode; children: ReactNode }) {
  return (
    <li className="grid grid-cols-[2.25rem_minmax(0,1fr)] border-t border-cut-rule py-4 first:border-t-2 first:border-t-ink">
      <span className="font-display text-[22px] font-extrabold leading-none text-ink">
        <Num v={n} src={CALC} />
      </span>
      <div>
        <p className="text-[17px] font-bold leading-snug text-ink">{title}</p>
        <p className="mt-1 text-[17px] leading-[1.6] text-ink">{children}</p>
      </div>
    </li>
  );
}

export default function ResistorPage() {
  const [r1, r2, r3] = SERIES.each;
  const [p1, p2, p3] = PARALLEL.each;
  const near = LOWER.nearest;
  const led = LED.nearest;
  return (
    <div className={LOOK_PAGE}>
      <article className="container pb-16">
        <ArticleSchema article={articleData} />
        <CombinedSchema webApp={webAppData} />

        <header className="pt-10 sm:pt-12">
          <PageTitle main="Voltage Drop Across a Resistor" sub="Calculator for series, parallel and dropping resistors" joiner=": " />
          <p className={clsx(LOOK_LEAD, 'mt-5 !max-w-[46rem]')}>
            <strong>
              The voltage drop across a resistor is its current times its resistance, <Eq>V = I × R</Eq>.
            </strong>{' '}
            Type a circuit to see it drawn, with the drop across every resistor.
          </p>
        </header>

        <section aria-label="Calculator" className="mt-7 border-t-2 border-ink pt-7">
          <ResistorTool />
        </section>

        <LookGuideBody className="mt-14 border-t border-cut-rule pt-10">
          <OnThisPage items={TOC} />

          <section aria-labelledby="steps" className="space-y-5">
            <h2 id="steps" className={H2}>
              How to calculate the voltage drop across a resistor
            </h2>
            <p className={P} data-src={CALC}>
              If you know the current, multiply: <Given v={SINGLE.amps} q="A" /> through <Given v={SINGLE.ohms} q="Ω" /> drops{' '}
              <Found v={SINGLE.volts} q="V" />. If you know only the source and the resistors, as in the circuit the calculator opens with, find the
              current first:
            </p>
            <ol className="max-w-[40rem]" data-src={CALC}>
              <Step n={1} title="Add up the resistors on the path">
                <Given v={r1.ohms} q="Ω" /> + <Given v={r2.ohms} q="Ω" /> + <Given v={r3.ohms} q="Ω" /> = <Given v={SERIES.totalOhms} q="Ω" />
              </Step>
              <Step n={2} title="Divide the source voltage by the total">
                <Given v={SERIES.volts} q="V" /> ÷ <Given v={SERIES.totalOhms} q="Ω" /> ≈ <Found v={SERIES.totalAmps} q="A" />, the current through
                all of them
              </Step>
              <Step n={3} title="Multiply that current by each resistor">
                <Found v={r1.volts} q="V" /> across <Given v={r1.ohms} q="Ω" />, <Found v={r2.volts} q="V" /> across <Given v={r2.ohms} q="Ω" /> and{' '}
                <Found v={r3.volts} q="V" /> across <Given v={r3.ohms} q="Ω" />
              </Step>
              <Step n={4} title="Check the sum">
                The drops add up to the <Given v={SERIES.volts} q="V" /> of the source. If yours don&apos;t, a resistor or a prefix is wrong:
                milliamps times ohms give millivolts, and milliamps times kilohms give volts.
              </Step>
            </ol>
          </section>

          <section aria-labelledby="series" className="space-y-4">
            <h2 id="series" className={H2}>
              Voltage drop in a series circuit
            </h2>
            <div className={PAIR}>
              <p className={P} data-src={CIRCUITS}>
                <strong>One current flows through everything on the path, so the voltage divides in proportion to the ohms.</strong> The largest
                resistor takes the most, and equal ones take equal parts. The drops always add up to the source voltage, which is Kirchhoff&apos;s
                voltage law.
              </p>
              <p className={P} data-src={CALC}>
                <strong>The shortcut without the current:</strong> <Eq>drop = source voltage</Eq> <Eq>× resistor ÷ total</Eq>. For the{' '}
                <Given v={r3.ohms} q="Ω" /> resistor above,{' '}
                <Eq>
                  <Given v={SERIES.volts} q="V" /> × <Given v={r3.ohms} q="Ω" /> ÷ <Given v={SERIES.totalOhms} q="Ω" />
                </Eq>{' '}
                ≈ <Found v={r3.volts} q="V" />.
              </p>
              <p className={P} data-src={CALC}>
                <strong>A missing drop</strong> is what the others leave. With <Given v={MISSING.volts} q="V" /> at the source and drops of{' '}
                <Given v={MISSING.known[0]} q="V" /> and <Given v={MISSING.known[1]} q="V" />, the third resistor takes{' '}
                <Found v={MISSING.rest} q="V" />. At <Given v={MISSING.amps} q="A" /> it has{' '}
                <Eq>
                  <Found v={MISSING.rest} q="V" /> ÷ <Given v={MISSING.amps} q="A" />
                </Eq>{' '}
                = <Found v={MISSING.ohms} q="Ω" />.
              </p>
              <p className={P} data-src={CIRCUITS}>
                <strong>If the path breaks</strong>, the current stops everywhere and no resistor drops anything. The whole source voltage then stands
                across the gap, and that is what a meter reads there.
              </p>
            </div>
          </section>

          <section aria-labelledby="parallel" className="space-y-5">
            <h2 id="parallel" className={H2}>
              Voltage drop in a parallel circuit
            </h2>
            <div className={BESIDE}>
              <div className="space-y-4">
                <p className={P} data-src={CIRCUITS}>
                  <strong>Resistors in parallel all have the same voltage across them, the full voltage of the source.</strong> The current is what
                  divides: each branch takes <Eq>I = V ÷ R</Eq>, so the smallest resistor takes the most, and the source supplies the sum.
                </p>
                <p className={P} data-src={CALC}>
                  <strong>Series and parallel together:</strong> turn each parallel group into its one resistor, work out the series circuit, then go
                  back into the group. With <Given v={MIXED.ohms} q="Ω" /> in series with <Given v={MIXED.branches[0]} q="Ω" /> and{' '}
                  <Given v={MIXED.branches[1]} q="Ω" /> in parallel on <Given v={MIXED.volts} q="V" />, the pair counts as{' '}
                  <Given v={MIXED.pairOhms} q="Ω" /> and the current is{' '}
                  <Eq>
                    <Given v={MIXED.volts} q="V" /> ÷ <Given v={MIXED.totalOhms} q="Ω" />
                  </Eq>{' '}
                  = <Found v={MIXED.amps} q="A" />. The first resistor drops <Found v={MIXED.firstV} q="V" />, and both of the pair have the other{' '}
                  <Found v={MIXED.pairV} q="V" />.
                </p>
                <p className={P}>
                  Lights along one cable are in parallel too, but there the ohms of the cable matter: the{' '}
                  <Link href="/calculators/landscape-lighting-voltage-drop-calculator" className={LINK}>
                    landscape lighting calculator
                  </Link>{' '}
                  shows how each one gets a little less.
                </p>
              </div>
              <Figure
                caption={
                  <>
                    <span data-src={CALC}>
                      <Given v={PARALLEL.volts} q="V" /> across <Given v={p1.ohms} q="Ω" />, <Given v={p2.ohms} q="Ω" /> and{' '}
                      <Given v={p3.ohms} q="Ω" />. The branches draw <Found v={PARALLEL.totalAmps} q="A" /> together, as one resistor of{' '}
                      <Found v={PARALLEL.totalOhms} q="Ω" /> would.
                    </span>
                    <SourceLine domains={[CIRCUITS]} />
                  </>
                }
              >
                <ParallelDrawing circuit={PARALLEL} id="parallel-example" alone />
              </Figure>
            </div>
            <p className={P}>
              For more circuits with their solutions, take <PracticeLink topics={['theory']}>ten practice questions on Ohm&apos;s law</PracticeLink>: series, parallel and power.
            </p>
          </section>

          <section aria-labelledby="divider" className="space-y-4">
            <h2 id="divider" className={H2}>
              The voltage divider
            </h2>
            <div className={PAIR}>
              <p className={P} data-src={CALC}>
                <strong>Two resistors in series give a lower voltage at the point between them:</strong> <Eq>output = source × R2</Eq>{' '}
                <Eq>÷ (R1 + R2)</Eq>, taken across R2. <Given v={DIVIDER.volts} q="V" /> on two resistors of <Given v={DIVIDER.ohms} q="Ω" /> gives{' '}
                <Found v={DIVIDER.open} q="V" />.
              </p>
              <p className={P} data-src={CALC}>
                <strong>A load across the output pulls it down</strong>, because it stands in parallel with R2. With a load of{' '}
                <Given v={DIVIDER.ohms} q="Ω" />, the same divider gives <Found v={DIVIDER.loaded} q="V" />. Dividers suit a signal or a reference
                that draws next to nothing.
              </p>
            </div>
          </section>

          <section aria-labelledby="lower" className="space-y-5">
            <h2 id="lower" className={H2}>
              How to lower a voltage with a resistor
            </h2>
            <div className={BESIDE}>
              <div className="space-y-4">
                <p className={P} data-src={CALC}>
                  <strong>Put the resistor in series with the load and let it take the difference:</strong> <Eq>R = (supply − load voltage)</Eq>{' '}
                  <Eq>÷ load current</Eq>. From <Given v={LOWER.supplyV} q="V" /> to <Given v={LOWER.loadV} q="V" /> at <Given v={LOWER.amps} q="A" />{' '}
                  that is{' '}
                  <Eq>
                    <Given v={LOWER.dropV} q="V" /> ÷ <Given v={LOWER.amps} q="A" />
                  </Eq>{' '}
                  = <Found v={LOWER.ohms} q="Ω" />. The nearest standard values are <Given v={near[0].ohms} q="Ω" />, which leaves the load{' '}
                  <Found v={near[0].loadV} q="V" />, and <Given v={near[1].ohms} q="Ω" />, which leaves it <Found v={near[1].loadV} q="V" />.
                </p>
                <p className={P} data-src={CALC}>
                  <strong>This works at one current.</strong> When the load draws half as much, the resistor drops half as much and the load gets{' '}
                  <Found v={LOWER.curve[1].loadV} q="V" />; when it draws nothing, the full <Given v={LOWER.supplyV} q="V" />. For a load whose
                  current changes, use a voltage regulator.
                </p>
                <p className={P} data-src={CALC}>
                  <strong>The resistor turns what it takes into heat:</strong> <Eq>P = V × I</Eq>, here{' '}
                  <Eq>
                    <Given v={LOWER.dropV} q="V" /> × <Given v={LOWER.amps} q="A" />
                  </Eq>{' '}
                  = <Found v={LOWER.watts} q="W" />. Use one rated for more than that, and check its data sheet for how the rating falls in a hot
                  place.
                </p>
              </div>
              <Figure
                caption={
                  <>
                    <span data-src={CALC}>
                      From <Given v={LOWER.supplyV} q="V" /> down to <Given v={LOWER.loadV} q="V" />: the resistor takes the first step, the load the
                      second.
                    </span>
                    <SourceLine domains={[CIRCUITS]} />
                  </>
                }
              >
                <DroppingDrawing drop={LOWER} id="lower-example" alone />
              </Figure>
            </div>
          </section>

          <section aria-labelledby="led" className="space-y-5">
            <h2 id="led" className={H2}>
              What resistor for an LED?
            </h2>
            <div className={PAIR}>
              <p className={P} data-src={CALC}>
                The same sum, with the LED&apos;s forward voltage as the load voltage: <Eq>R = (supply − forward voltage)</Eq> <Eq>÷ LED current</Eq>.
                An LED of <Given v={LED.loadV} q="V" /> and <Given v={LED.amps} q="A" /> on <Given v={LED.supplyV} q="V" /> needs{' '}
                <Eq>
                  <Given v={LED.dropV} q="V" /> ÷ <Given v={LED.amps} q="A" />
                </Eq>{' '}
                = <Found v={LED.ohms} q="Ω" />. <strong>Take the next standard value up,</strong> <Given v={led[1].ohms} q="Ω" />, and it draws{' '}
                <Found v={led[1].amps} q="A" />; with <Given v={led[0].ohms} q="Ω" /> it would draw <Found v={led[0].amps} q="A" />, more than it is
                made for.
              </p>
              <div className="border-t-2 border-ink pt-3" data-src={E_SERIES_DOMAIN}>
                <h3 className="font-display text-[16px] font-semibold text-ink">The values resistors come in</h3>
                <p className="mt-2 grid grid-cols-8 gap-x-3 gap-y-1.5 font-figures text-[15px] tabular-nums text-ink">
                  {E24.map((v) => (
                    <span key={v} className={clsx(E12.includes(v) && 'font-bold')}>
                      <Num v={v} src={E_SERIES_DOMAIN} />
                    </span>
                  ))}
                </p>
                <p className="mt-3 text-[15px] leading-[1.55] text-cut-caption">
                  The E24 series, times any power of <Num v={10} src={E_SERIES_DOMAIN} />: <Num v={47} src={E_SERIES_DOMAIN} /> stands for{' '}
                  <Given v={4.7} q="Ω" />, <Given v={47} q="Ω" />, <Given v={470} q="Ω" /> and so on. Resistors of ±
                  <Val v={E24_TOLERANCES_PCT[0]} unit="%" src={E_SERIES_DOMAIN} /> and ±
                  <Val v={E24_TOLERANCES_PCT[1]} unit="%" src={E_SERIES_DOMAIN} /> are made in all of them, those of ±
                  <Val v={E12_TOLERANCE_PCT} unit="%" src={E_SERIES_DOMAIN} /> in the bold ones, the E12 series.
                </p>
                <SourceLine domains={[E_SERIES_DOMAIN]} />
              </div>
            </div>
          </section>

          <section aria-labelledby="measure" className="space-y-4">
            <h2 id="measure" className={H2}>
              How to measure voltage drop with a multimeter
            </h2>
            <div className={PAIR}>
              <p className={P} data-src={METERS}>
                <strong>Set the meter to volts and touch its probes to the two ends of the resistor</strong>, with the circuit on. The meter is then
                in parallel with the resistor. To read the current instead, open the circuit and put the meter, set to amps, into the gap, in series.
                Measure only low-voltage circuits this way; work on live house wiring is for a qualified electrician.
              </p>
              <p className={P} data-src={METERS}>
                <strong>The meter lowers what it measures a little</strong>, because it adds a path beside the resistor. The U.S. Department of
                Energy&apos;s handbook works an example: across one of two <Val v={100} unit="kΩ" src={METERS} /> resistors on{' '}
                <Val v={METER.source} unit="V" src={METERS} />, where <Val v={110} unit="V" src={METERS} /> stand, a meter of{' '}
                <Val v={4.4} unit="MΩ" src={METERS} /> reads <Val v={108.9} unit="V" src={METERS} />. The effect grows as the resistor comes closer to
                the meter&apos;s own ohms.
              </p>
            </div>
          </section>

          <section aria-labelledby="faq" className="space-y-6">
            <h2 id="faq" className={H2}>
              Questions
            </h2>
            <div className={clsx(PAIR, '!gap-y-8')}>
              <div className="space-y-1.5">
                <h3 className={H3}>Is the voltage the same across resistors in series?</h3>
                <p className={P} data-src={CIRCUITS}>
                  Only when they are equal. In series the current is the same and the voltage divides by the ohms; in parallel the voltage is the same
                  and the current divides.
                </p>
              </div>
              <div className="space-y-1.5">
                <h3 className={H3}>Does a resistor reduce voltage or current?</h3>
                <p className={P} data-src={CIRCUITS}>
                  Both. It lowers the current the source can drive around the path, and that current drops a voltage across it, which leaves less for
                  the rest of the path.
                </p>
              </div>
              <div className="space-y-1.5">
                <h3 className={H3}>How do you find the voltage after a resistor?</h3>
                <p className={P} data-src={CALC}>
                  Subtract the drops passed so far from the source voltage. After the <Given v={r1.ohms} q="Ω" /> resistor of the example{' '}
                  <Found v={r1.afterV} q="V" /> of the <Given v={SERIES.volts} q="V" /> are left, and after the <Given v={r2.ohms} q="Ω" /> one{' '}
                  <Found v={r2.afterV} q="V" />. The calculator lists them in the column &ldquo;Left after it&rdquo;.
                </p>
              </div>
              <div className="space-y-1.5">
                <h3 className={H3}>What if I know the voltage and the current?</h3>
                <p className={P}>
                  Then <Eq>R = V ÷ I</Eq>. The{' '}
                  <Link href="/calculators/ohms-law-calculator" className={LINK}>
                    Ohm&apos;s law calculator
                  </Link>{' '}
                  finds any one of voltage, current, resistance and power from two others.
                </p>
              </div>
              <div className="space-y-1.5">
                <h3 className={H3}>Is this the voltage drop electricians talk about?</h3>
                <p className={P}>
                  It is the same law, with a wire as the resistor. The drop along a run of wire is what the{' '}
                  <Link href="/calculators/voltage-drop-calculator" className={LINK}>
                    voltage drop calculator
                  </Link>{' '}
                  works out, and the{' '}
                  <Link href="/guides/voltage-drop-formula" className={LINK}>
                    voltage drop formula
                  </Link>{' '}
                  guide shows by hand.
                </p>
              </div>
            </div>
          </section>

          <section aria-label="Sources and notices" className={LOOK_SOURCES_SECTION}>
            <Sources
              domains={[CIRCUITS, METERS, E_SERIES_DOMAIN]}
              headingClassName={LOOK_SOURCES_HEADING}
              listClassName={LOOK_SOURCES_LIST}
              linkClassName={LINK}
              noteClassName={LOOK_SOURCES_NOTE}
            />
            <p>
              The{' '}
              <Link href="/methodology#circuits" className={LINK}>
                methodology page
              </Link>{' '}
              describes each source and how the calculated values are derived.
            </p>
          </section>
          <Byline route={ROUTE} className={LOOK_BYLINE} linkClassName={LOOK_BYLINE_LINK} />
        </LookGuideBody>
      </article>
    </div>
  );
}
