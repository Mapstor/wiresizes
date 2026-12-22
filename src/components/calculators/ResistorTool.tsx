'use client';

// The resistor calculator in the look (WSZ-053, moved from voltagedropcalculator.org; D-35, D-54): the voltage across each
// resistor of a series or parallel circuit, and the resistor that lowers a supply to what a load or an LED needs. Every number comes from
// src/lib/calculations/resistor-circuits.ts. The drawing beside the form follows the fields from the start; the answer
// follows them too once one is changed (D-50). A share link restores the inputs.
import { useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { clsx } from 'clsx';
import Link from '@/components/look/SiteLink';
import { Num } from '@/components/content/Num';
import { Val } from '@/components/content/Val';
import { DroppingDrawing, ParallelDrawing, SeriesDrawing, Si } from '@/components/look/CircuitDrawings';
import { ResultActions } from '@/components/look/ResultActions';
import { StaleNote } from '@/components/look/StaleNote';
import { RESULT_SPLIT, RESULT_WORK } from '@/components/look/styles';
import { BUTTON_PRIMARY, BUTTON_SECONDARY, Field, Segmented, TextInput, describedBy } from '@/components/look/Form';
import { focusResults, useFieldErrors, useLiveAnswer, useUrlState } from '@/lib/hooks/useCalculatorForm';
import { buildQuery, choiceParam, fieldNumber, numberParam } from '@/lib/calculations/fields';
import {
  CIRCUIT_LIMITS,
  ENGINE_ID,
  ampsOk,
  droppingResistor,
  ohmsOk,
  parallelCircuit,
  readResistors,
  seriesCircuit,
  shownNumber,
  voltsOk,
} from '@/lib/calculations/resistor-circuits';
import type { CircuitResult, DroppingResistor, LoadKind } from '@/lib/calculations/resistor-circuits';
import { movedResistorLink } from '@/lib/moved-links';
import { E_SERIES_DOMAIN } from '@/lib/verified/e-series';

const CALC = `calc:${ENGINE_ID}`;
const LINK = 'text-ink underline decoration-cut-line decoration-2 underline-offset-[3px] hover:text-cut-deep';
const PCT = { fixed: 1 };

type Mode = 'series' | 'parallel' | 'lower';
type AmpsUnit = 'mA' | 'A';

interface Inputs {
  mode: Mode;
  /** Field texts */
  volts: string;
  resistors: string;
  load: LoadKind;
  supply: string;
  needs: string;
  amps: string;
  ampsUnit: AmpsUnit;
}

const DEFAULTS: Inputs = {
  mode: 'series',
  volts: '12',
  resistors: '100, 220, 330',
  load: 'device',
  supply: '5',
  needs: '3.3',
  amps: '20',
  ampsUnit: 'mA',
};

type FieldName = 'volts' | 'resistors' | 'supply' | 'needs' | 'amps';

const ampsOf = (i: Inputs) => (i.ampsUnit === 'mA' ? Number((fieldNumber(i.amps) / 1000).toPrecision(12)) : fieldNumber(i.amps));

function errorsOf(i: Inputs): Partial<Record<FieldName, string>> {
  const errors: Partial<Record<FieldName, string>> = {};
  if (i.mode !== 'lower') {
    if (!voltsOk(fieldNumber(i.volts))) errors.volts = 'From 0.1 V to 1,000 V.';
    const list = readResistors(i.resistors);
    if (list.length === 0) errors.resistors = 'Enter at least one resistor.';
    else if (list.some(Number.isNaN)) errors.resistors = 'Write numbers with commas between them, such as 100, 4.7k, 1M.';
    else if (list.length > CIRCUIT_LIMITS.resistors) errors.resistors = 'Up to 10 resistors.';
    else if (!list.every(ohmsOk)) errors.resistors = 'Each from 0.1 Ω to 10 MΩ.';
    return errors;
  }
  const supply = fieldNumber(i.supply);
  if (!voltsOk(supply)) errors.supply = 'From 0.1 V to 1,000 V.';
  const needs = fieldNumber(i.needs);
  if (!voltsOk(needs) || (!errors.supply && needs >= supply)) errors.needs = 'Above 0 V and below the supply.';
  if (!ampsOk(ampsOf(i))) errors.amps = i.ampsUnit === 'mA' ? 'From 0.001 mA to 100,000 mA.' : 'From 0.000001 A to 100 A.';
  return errors;
}

type Computed = { inputs: Inputs } & ({ circuit: CircuitResult; drop: null } | { circuit: null; drop: DroppingResistor });

function compute(inputs: Inputs): Computed | null {
  if (Object.keys(errorsOf(inputs)).length > 0) return null;
  if (inputs.mode === 'lower') {
    const drop = droppingResistor({ kind: inputs.load, supplyV: fieldNumber(inputs.supply), loadV: fieldNumber(inputs.needs), amps: ampsOf(inputs) });
    return drop ? { inputs, drop, circuit: null } : null;
  }
  const circuit = (inputs.mode === 'series' ? seriesCircuit : parallelCircuit)(fieldNumber(inputs.volts), readResistors(inputs.resistors));
  return circuit ? { inputs, circuit, drop: null } : null;
}

function inputsFromQuery(params: URLSearchParams): Inputs {
  const list = params.get('r');
  return {
    mode: choiceParam(params, 'mode', ['series', 'parallel', 'lower'] as Mode[]) ?? DEFAULTS.mode,
    volts: numberParam(params, 'v') ?? DEFAULTS.volts,
    resistors: list !== null && /^[\d.,;\skKMRΩ]{1,120}$/u.test(list) ? list : DEFAULTS.resistors,
    load: choiceParam(params, 'load', ['device', 'led'] as LoadKind[]) ?? DEFAULTS.load,
    supply: numberParam(params, 'supply') ?? DEFAULTS.supply,
    needs: numberParam(params, 'needs') ?? DEFAULTS.needs,
    amps: numberParam(params, 'amps') ?? DEFAULTS.amps,
    ampsUnit: choiceParam(params, 'unit', ['mA', 'A'] as AmpsUnit[]) ?? DEFAULTS.ampsUnit,
  };
}

export function ResistorTool() {
  const [inputs, setInputs] = useState<Inputs>(DEFAULTS);
  const [result, setResult] = useState<Computed | null>(null);
  // the drawing keeps the last circuit that made sense while a field is being retyped
  const live = useMemo(() => compute(inputs), [inputs]);
  const [drawn, setDrawn] = useState<Computed>(() => compute(DEFAULTS) as Computed);
  if (live && live !== drawn) setDrawn(live);
  const formRef = useRef<HTMLFormElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const fieldErrors = useFieldErrors();
  const errors = errorsOf(inputs);
  const query = useMemo(() => {
    if (!result) return '';
    const i = result.inputs;
    return i.mode === 'lower'
      ? buildQuery({ mode: i.mode, load: i.load, supply: i.supply, needs: i.needs, amps: i.amps, unit: i.ampsUnit })
      : buildQuery({ mode: i.mode, v: i.volts, r: i.resistors });
  }, [result]);
  const { markChanged, shareUrl } = useUrlState(query, (params) => {
    const next = inputsFromQuery(movedResistorLink(params));
    setInputs(next);
    setResult(compute(next));
  });
  const stale = useLiveAnswer(inputs, DEFAULTS, compute, setResult);

  const update = (patch: Partial<Inputs>) => {
    markChanged();
    setInputs((prev) => ({ ...prev, ...patch }));
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (Object.keys(errors).length > 0) {
      fieldErrors.revealAll(formRef.current);
      return;
    }
    markChanged();
    setResult(compute(inputs));
    window.requestAnimationFrame(() => focusResults(headingRef.current));
  };

  const onReset = () => {
    markChanged();
    fieldErrors.reset();
    setInputs(DEFAULTS);
    setResult(null);
  };

  const shown = (name: FieldName) => fieldErrors.shown(name, errors[name]);
  const text = (name: FieldName, hint = false) => ({
    id: name,
    value: inputs[name],
    onChange: (value: string) => update({ [name]: value }),
    onBlur: () => fieldErrors.touch(name),
    error: shown(name),
    describedById: describedBy(name, shown(name), hint),
  });
  const led = inputs.load === 'led';

  return (
    <div>
      <div className="grid gap-x-12 gap-y-7 lg:grid-cols-[minmax(0,25rem)_minmax(0,1fr)]">
        <form ref={formRef} onSubmit={onSubmit} noValidate aria-label="Resistor voltage drop calculator" className="order-2 space-y-6 lg:order-1">
          <Segmented
            name="mode"
            legend="Circuit"
            value={inputs.mode}
            options={[
              { value: 'series', label: 'Series' },
              { value: 'parallel', label: 'Parallel' },
              { value: 'lower', label: 'Lower a voltage' },
            ]}
            onChange={(mode) => update({ mode })}
          />
          {inputs.mode !== 'lower' ? (
            <>
              <Field id="volts" label="Source voltage, volts" error={shown('volts')}>
                <TextInput {...text('volts')} className="max-w-[11rem]" />
              </Field>
              <Field
                id="resistors"
                label="Resistors, in ohms"
                hint={
                  <>
                    Up to <Num v={CIRCUIT_LIMITS.resistors} src={CALC} />, separated by commas. Add k for thousands, M for millions.
                  </>
                }
                error={shown('resistors')}
              >
                <TextInput {...text('resistors', true)} inputMode="text" />
              </Field>
            </>
          ) : (
            <>
              <Segmented
                name="load"
                legend="For"
                value={inputs.load}
                options={[
                  { value: 'device', label: 'A load' },
                  { value: 'led', label: 'An LED' },
                ]}
                onChange={(load) => update({ load })}
              />
              <div className="grid grid-cols-2 gap-x-5">
                <Field id="supply" label="Supply, volts" error={shown('supply')}>
                  <TextInput {...text('supply')} />
                </Field>
                <Field id="needs" label={led ? 'LED’s forward volts' : 'Volts the load needs'} error={shown('needs')}>
                  <TextInput {...text('needs')} />
                </Field>
              </div>
              <Field
                id="amps"
                label={led ? 'LED’s current' : 'Current it draws'}
                hint={led ? 'Both from its data sheet.' : 'The resistor suits one current only.'}
                error={shown('amps')}
              >
                <div className="flex gap-2">
                  <TextInput {...text('amps', true)} className="max-w-[9rem]" />
                  <Segmented
                    name="amps-unit"
                    legend="Unit of the current"
                    srLegend
                    value={inputs.ampsUnit}
                    options={[
                      { value: 'mA', label: 'mA' },
                      { value: 'A', label: 'A' },
                    ]}
                    onChange={(ampsUnit) => update({ ampsUnit })}
                  />
                </div>
              </Field>
            </>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" className={BUTTON_PRIMARY}>
              Calculate
            </button>
            <button type="button" onClick={onReset} className={BUTTON_SECONDARY}>
              Reset
            </button>
          </div>
        </form>

        <figure className="order-1 min-w-0 lg:order-2">
          {drawn.drop ? (
            <DroppingDrawing drop={drawn.drop} />
          ) : drawn.circuit.kind === 'series' ? (
            <SeriesDrawing circuit={drawn.circuit} />
          ) : (
            <ParallelDrawing circuit={drawn.circuit} />
          )}
          <figcaption className="mt-3 max-w-[40rem] border-t border-cut-rule pt-3 text-[15px] leading-[1.55] text-cut-caption">
            {drawn.drop
              ? 'The voltage stays level along the wires. The resistor takes what the load doesn’t need, at this one current.'
              : drawn.circuit.kind === 'series'
                ? 'The voltage stays level along the wires and falls across each resistor. The more ohms one has, the wider it is drawn and the more volts it takes.'
                : 'Every branch reaches from the top wire to the bottom one, so each resistor has the whole voltage. The wires are drawn as thick as their share of the current.'}
          </figcaption>
        </figure>
      </div>

      {result && stale && <StaleNote />}
      {result && <Result result={result} headingRef={headingRef} shareUrl={shareUrl} />}
    </div>
  );
}

type HeadingRef = React.RefObject<HTMLHeadingElement | null>;

function ResultHeading({ headingRef, children }: { headingRef: HeadingRef; children: ReactNode }) {
  return (
    <h2 id="result-heading" ref={headingRef} tabIndex={-1} className="font-display text-[15px] font-semibold text-ink focus:outline-none">
      {children}
    </h2>
  );
}

const HEAD =
  'border-b border-ink py-2 pl-2 text-right align-bottom text-[13.5px] font-semibold leading-tight text-[#2b2b2b] first:pl-0 first:text-left';
const CELL = 'whitespace-nowrap border-b border-cut-rule py-2 pl-2 text-right font-figures text-[14px] tabular-nums sm:text-[15px]';
/** Left out on phones. */
const SPARE = 'max-sm:hidden';
const NAME = 'whitespace-nowrap border-b border-cut-rule py-2 text-left font-normal text-[15px]';

/** A ruled table of results. `spare` is a column phones leave out, since the drawing and the drops already show it. */
function Table({ caption, head, spare, children }: { caption: string; head: ReactNode[]; spare?: number; children: ReactNode }) {
  return (
    <div className="mt-7 max-w-full overflow-x-auto">
      <table className="w-full max-w-[40rem] border-collapse [border-bottom:2px_solid_#111111] [border-top:3px_double_#111111]" data-src={CALC}>
        <caption className="pb-2 text-left font-display text-[16px] font-semibold text-ink">{caption}</caption>
        <thead>
          <tr>
            {head.map((h, i) => (
              <th key={i} scope="col" className={clsx(HEAD, i === spare && SPARE)}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

/** One of the answer's figures with what it belongs to under it. */
function Figure({ value, children }: { value: ReactNode; children: ReactNode }) {
  return (
    <li>
      <span className="block font-mono text-[28px] font-medium leading-none tracking-[-0.02em] text-ink sm:text-[36px]">{value}</span>
      <span className="mt-2 block text-[15px] text-cut-muted">{children}</span>
    </li>
  );
}

function ResistorName({ k, ohms }: { k: number; ohms: number }) {
  return (
    <>
      <span className="font-semibold text-ink">R{k + 1}</span>, <Si v={ohms} q="Ω" entered />
    </>
  );
}

/** "=" when the terms as shown give the result as shown, else "≈". */
const sign = (shownTerms: number, result: number) => (Math.abs(shownTerms - result) <= Math.abs(result) * 1e-9 ? '=' : '≈');

function Result({ result, headingRef, shareUrl }: { result: Computed; headingRef: HeadingRef; shareUrl: () => string }) {
  return (
    <section aria-labelledby="result-heading" className={RESULT_SPLIT}>
      <div>
        {result.drop ? <DropAnswer drop={result.drop} headingRef={headingRef} /> : <CircuitAnswer circuit={result.circuit} headingRef={headingRef} />}
      </div>
      <div className={RESULT_WORK}>{result.drop ? <DropWork drop={result.drop} /> : <CircuitWork circuit={result.circuit} />}</div>
      <ResultActions shareUrl={shareUrl} />
    </section>
  );
}

function CircuitAnswer({ circuit, headingRef }: { circuit: CircuitResult; headingRef: HeadingRef }) {
  const { each, volts, totalOhms, totalAmps, totalWatts } = circuit;
  const n = each.length;
  const series = circuit.kind === 'series';
  const source = <Val v={volts} unit="V" src="input" />;
  const largest = each.reduce((best, r, k) => ((series ? r.volts > each[best].volts : r.amps > each[best].amps) ? k : best), 0);
  return (
    <>
      <ResultHeading headingRef={headingRef}>
        {n === 1 ? (
          <>One resistor across {source}</>
        ) : (
          <>
            <Num v={n} src={CALC} /> resistors in {series ? 'series' : 'parallel'} across {source}: the {series ? 'drop' : 'current'} of each
          </>
        )}
      </ResultHeading>
      <ul className="mt-4 flex flex-wrap gap-x-9 gap-y-5">
        {!series && <Figure value={source}>across every one</Figure>}
        {each.map((r, k) => (
          <Figure key={k} value={series ? <Si v={r.volts} q="V" /> : <Si v={r.amps} q="A" />}>
            <ResistorName k={k} ohms={r.ohms} />
          </Figure>
        ))}
      </ul>
      <p className="mt-5 max-w-[38rem] text-[17px] leading-[1.6] text-ink">
        {n === 1 ? (
          <>
            <strong>A single resistor drops the whole {source}.</strong> The current through it is <Si v={totalAmps} q="A" />.
          </>
        ) : series ? (
          <>
            <strong>
              The same <Si v={totalAmps} q="A" /> flows through {n === 2 ? 'both' : 'all of them'}
            </strong>
            , and the drops add up to the {source} of the source. R{largest + 1} has the most ohms, so it takes the most volts.
          </>
        ) : (
          <>
            <strong>
              {n === 2 ? 'Both' : 'All'} drop the full {source}
            </strong>{' '}
            and share the current, <Si v={totalAmps} q="A" /> in all. R{largest + 1} has the fewest ohms, so it takes the most.
          </>
        )}
      </p>
      <Table
        caption={series ? 'Around the loop' : 'Branch by branch'}
        head={series ? ['Resistor', 'Drop', 'Share', 'Left after it', 'Heat'] : ['Resistor', 'Drop', 'Current', 'Share', 'Heat']}
        spare={series ? 2 : 3}
      >
        {each.map((r, k) => (
          <tr key={k}>
            <th scope="row" className={NAME}>
              <ResistorName k={k} ohms={r.ohms} />
            </th>
            <td className={clsx(CELL, series && 'font-semibold')}>{series ? <Si v={r.volts} q="V" /> : source}</td>
            {!series && (
              <td className={clsx(CELL, 'font-semibold')}>
                <Si v={r.amps} q="A" />
              </td>
            )}
            <td className={clsx(CELL, SPARE)}>
              <Val v={(series ? r.ohms / totalOhms : r.amps / totalAmps) * 100} unit="%" src={CALC} format={PCT} />
            </td>
            {series && (
              <td className={CELL}>
                <Si v={r.afterV} q="V" />
              </td>
            )}
            <td className={CELL}>
              <Si v={r.watts} q="W" />
            </td>
          </tr>
        ))}
        {n > 1 && (
          <tr className="[&>*]:border-t [&>*]:border-t-ink">
            <th scope="row" className={NAME}>
              <span className="font-semibold text-ink">As one</span>, <Si v={totalOhms} q="Ω" />
            </th>
            <td className={CELL}>{source}</td>
            {!series && (
              <td className={CELL}>
                <Si v={totalAmps} q="A" />
              </td>
            )}
            <td className={clsx(CELL, SPARE)}>
              <Val v={100} unit="%" src={CALC} />
            </td>
            {series && (
              <td className={CELL}>
                <Si v={0} q="V" />
              </td>
            )}
            <td className={CELL}>
              <Si v={totalWatts} q="W" />
            </td>
          </tr>
        )}
      </Table>
    </>
  );
}

function CircuitWork({ circuit }: { circuit: CircuitResult }) {
  const { each, volts, totalOhms, totalAmps } = circuit;
  const n = each.length;
  const series = circuit.kind === 'series';
  const source = <Val v={volts} unit="V" src="input" />;
  const hottest = Math.max(...each.map((r) => r.watts));
  // up to four resistors are worked in full; of more, the first and the one that takes most
  const largest = each.reduce((best, r, k) => ((series ? r.volts > each[best].volts : r.amps > each[best].amps) ? k : best), 0);
  const worked = n <= 4 ? each.map((_, k) => k) : [...new Set([0, largest])];
  const totalText = <Si v={totalOhms} q="Ω" entered={series} />;
  return (
    <div className="mt-8 max-w-[38rem] space-y-4 text-[17px] leading-[1.65] text-ink">
      {series ? (
        <>
          {n > 1 && (
            <p>
              <strong>The resistances add up:</strong>{' '}
              {each.map((r, k) => (
                <span key={k}>
                  {k > 0 && ' + '}
                  <Si v={r.ohms} q="Ω" entered />
                </span>
              ))}{' '}
              = {totalText}.
            </p>
          )}
          <p>
            <strong>The current</strong> is the source voltage over that total: {source} ÷ {totalText}{' '}
            {sign(shownNumber(volts / totalOhms, 'A'), totalAmps)} <Si v={totalAmps} q="A" />.
          </p>
          <p>
            <strong>Each drop</strong> is that current times the resistor, V = I × R, which is the same as the resistor&apos;s share of the source
            voltage:
          </p>
          <ul className="space-y-1.5">
            {worked.map((k) => (
              <li key={k}>
                R{k + 1}: {source} × <Si v={each[k].ohms} q="Ω" entered /> ÷ {totalText} {sign(shownNumber(each[k].volts, 'V'), each[k].volts)}{' '}
                <Si v={each[k].volts} q="V" />
              </li>
            ))}
          </ul>
        </>
      ) : (
        <>
          <p>
            <strong>Every resistor</strong> is connected straight across the source, so each has {source} across it. Each current is I = V ÷ R:
          </p>
          <ul className="space-y-1.5">
            {worked.map((k) => (
              <li key={k}>
                R{k + 1}: {source} ÷ <Si v={each[k].ohms} q="Ω" entered /> {sign(shownNumber(each[k].amps, 'A'), each[k].amps)}{' '}
                <Si v={each[k].amps} q="A" />
              </li>
            ))}
          </ul>
          {n > 1 && (
            <p>
              <strong>Together</strong> they draw <Si v={totalAmps} q="A" />, as a single resistor of {source} ÷ <Si v={totalAmps} q="A" /> ≈{' '}
              <Si v={totalOhms} q="Ω" /> would. That is always less than the smallest of them.
            </p>
          )}
        </>
      )}
      <p>
        <strong>The heat</strong> in each is P = V × I. Use resistors rated above it: here more than <Si v={hottest} q="W" />.
      </p>
      <p className="border-t border-cut-rule pt-3 text-[15px] text-[#333333]">
        Ideal wires and exact resistances are assumed; a real resistor is off by up to its tolerance.{' '}
        <Link href="/methodology#circuits" className={LINK}>
          How these values are calculated
        </Link>
        .
      </p>
    </div>
  );
}

function DropAnswer({ drop, headingRef }: { drop: DroppingResistor; headingRef: HeadingRef }) {
  const led = drop.kind === 'led';
  const amps = <Si v={drop.amps} q="A" entered />;
  const supply = <Val v={drop.supplyV} unit="V" src="input" />;
  const load = <Val v={drop.loadV} unit="V" src="input" />;
  const up = drop.nearest[drop.nearest.length - 1];
  return (
    <>
      <ResultHeading headingRef={headingRef}>
        The resistor that brings {supply} down to {load} at {amps}
      </ResultHeading>
      <ul className="mt-4 flex flex-wrap items-end gap-x-9 gap-y-4">
        <Figure value={<Si v={drop.ohms} q="Ω" />}>in series with the {led ? 'LED' : 'load'}</Figure>
        <Figure value={<Si v={drop.watts} q="W" />}>of heat in it</Figure>
      </ul>
      <p className="mt-5 max-w-[38rem] text-[17px] leading-[1.6] text-ink">
        {drop.nearest.length === 1 ? (
          <strong>
            <Si v={up.ohms} q="Ω" entered /> is a standard value.
          </strong>
        ) : led ? (
          <>
            <strong>
              Take <Si v={up.ohms} q="Ω" entered />, the next standard value up.
            </strong>{' '}
            The LED then draws <Si v={up.amps} q="A" />, a little under its {amps}.
          </>
        ) : (
          <>
            <strong>
              No standard resistor has <Si v={drop.ohms} q="Ω" />.
            </strong>{' '}
            The two next to it leave the load a little more or a little less than {load}.
          </>
        )}
      </p>
      <Table caption="Standard values next to it (E24)" head={['Resistor', led ? 'LED draws' : 'Load gets', 'Heat']}>
        {drop.nearest.map((s) => (
          <tr key={s.ohms}>
            <th scope="row" className={clsx(NAME, 'font-semibold')} data-src={E_SERIES_DOMAIN}>
              <Si v={s.ohms} q="Ω" entered />
            </th>
            <td className={clsx(CELL, 'font-semibold')}>{led ? <Si v={s.amps} q="A" /> : <Si v={s.loadV} q="V" />}</td>
            <td className={CELL}>
              <Si v={s.watts} q="W" />
            </td>
          </tr>
        ))}
      </Table>
    </>
  );
}

function DropWork({ drop }: { drop: DroppingResistor }) {
  const led = drop.kind === 'led';
  const amps = <Si v={drop.amps} q="A" entered />;
  const supply = <Val v={drop.supplyV} unit="V" src="input" />;
  const load = <Val v={drop.loadV} unit="V" src="input" />;
  const takes = <Val v={drop.dropV} unit="V" src={CALC} format={{ upTo: 6 }} />;
  return (
    <>
      <div className="mt-8 max-w-[38rem] space-y-4 text-[17px] leading-[1.65] text-ink">
        <p>
          <strong>The resistor takes the difference:</strong> {supply} − {load} = {takes}.
        </p>
        <p>
          <strong>Its resistance</strong> is that over the current: {takes} ÷ {amps} {sign(shownNumber(drop.ohms, 'Ω'), drop.ohms)}{' '}
          <Si v={drop.ohms} q="Ω" />.
        </p>
        <p>
          <strong>Its heat</strong> is the two multiplied: {takes} × {amps} {sign(shownNumber(drop.watts, 'W'), drop.watts)}{' '}
          <Si v={drop.watts} q="W" />. Choose one rated above that.
        </p>
        {led ? (
          <p>
            <strong>Why a resistor at all:</strong> an LED&apos;s voltage hardly changes with its current, so without one a small rise in the supply
            becomes a large rise in current.
          </p>
        ) : (
          <p>
            <strong>It suits this current only.</strong> When the load draws less, less is dropped and its voltage rises:
          </p>
        )}
      </div>
      {!led && (
        <Table caption="The load’s voltage as its current changes" head={['Load draws', 'Load gets']}>
          {drop.curve.map((c) => (
            <tr key={c.share}>
              <th scope="row" className={NAME}>
                <Si v={c.amps} q="A" />
              </th>
              <td className={clsx(CELL, c.share === 1 && 'font-semibold')}>
                <Si v={c.loadV} q="V" />
              </td>
            </tr>
          ))}
        </Table>
      )}
      <p className="mt-5 max-w-[38rem] border-t border-cut-rule pt-3 text-[15px] leading-[1.6] text-[#333333]">
        {led ? 'The LED is taken to keep its forward voltage. ' : 'For a load whose current changes, use a voltage regulator instead. '}
        <Link href="/methodology#circuits" className={LINK}>
          How these values are calculated
        </Link>
        .
      </p>
    </>
  );
}
