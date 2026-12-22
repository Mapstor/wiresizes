'use client';

// The conduit fill calculator in the look (WSZ-039; wires of different sizes since WSZ-056): the smallest conduit for a list of
// wires, or how many wires of one size a conduit takes. The conduit is drawn cut open beside the form with those wires in it,
// to scale, and follows the fields from the start; the answer with every trade size follows them once one is changed (D-50).
// Engines: conduitFill (NEC 2023 Annex C's counts) and pullSize (areas added up) in src/lib/calculations. A share link
// restores the inputs, and links from before the list still open the same pull.
import { useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { clsx } from 'clsx';
import Link from '@/components/look/SiteLink';
import { Num } from '@/components/content/Num';
import { Size } from '@/components/content/Size';
import { Val } from '@/components/content/Val';
import { ValText } from '@/components/content/ValText';
import { ConduitCut, nmCut } from '@/components/look/ConduitCut';
import type { CutWires } from '@/components/look/ConduitCut';
import { ResultActions } from '@/components/look/ResultActions';
import { RESULT_SPLIT, RESULT_WORK } from '@/components/look/styles';
import { StaleNote } from '@/components/look/StaleNote';
import { BUTTON_PRIMARY, BUTTON_SECONDARY, Field, Segmented, SelectInput, TextInput } from '@/components/look/Form';
import { focusResults, useFieldErrors, useLiveAnswer, useUrlState } from '@/lib/hooks/useCalculatorForm';
import { fieldNumber } from '@/lib/calculations/fields';
import { areaCmil, formatSize } from '@/lib/verified/awg';
import type { SizeKey } from '@/lib/verified/awg';
import { CONDUIT_FILL_CALC, CONDUIT_FILL_ERROR_MESSAGES, conduitFill, isConduitFillError, racewayInSentence } from '@/lib/calculations/conduit-fill';
import type { ConduitFillResult } from '@/lib/calculations/conduit-fill';
import { FILL_AREA_CALC, insideDiameter, shownPercent, wireDiameter } from '@/lib/calculations/fill-areas';
import { PULL_CALC, PULL_ERROR_MESSAGES, PULL_KINDS, PULL_LIMITS, isPullError, pullSize, pullSizes } from '@/lib/calculations/pull-size';
import type { PullResult, PullRoom, PullWires } from '@/lib/calculations/pull-size';
import { CONDUCTOR_TYPES, CONDUIT_FILL_DOMAIN, FILL_NOTES, RACEWAYS, TRADE_SIZES, conductorType } from '@/lib/verified/nec-annex-c';
import { table8Row } from '@/lib/verified/nec-ch9-table8';
import { RACEWAY_NAMES } from '@/lib/conduit-chart-page';
import { DEFAULTS, errorsOf, inputsFromQuery, optionsFor, queryOf, settle } from '@/lib/conduit-fill-link';
import type { Inputs, WireRow } from '@/lib/conduit-fill-link';

const CALC = CONDUIT_FILL_CALC;
const SRC = CONDUIT_FILL_DOMAIN;
const LINK = 'text-ink underline decoration-cut-line decoration-2 underline-offset-[3px] hover:text-cut-deep';

/** "3 AWG", "250 kcmil", or the name of a cable. */
const sizeLabel = (type: string, size: string) => (type === 'nm' ? size : formatSize(size as SizeKey));

type Answer = { mode: 'count'; r: ConduitFillResult } | { mode: 'size'; r: PullResult };
type Outcome = { inputs: Inputs; answer: Answer } | { inputs: Inputs; error: string };

const toPull = (w: WireRow): PullWires => (w.type === 'cable' ? { n: fieldNumber(w.n), type: w.type, widthIn: fieldNumber(w.width) } : { n: fieldNumber(w.n), type: w.type, size: w.size });

function compute(i: Inputs): Outcome | null {
  if (Object.keys(errorsOf(i)).length > 0) return null;
  if (i.mode === 'size') {
    const r = pullSize({ raceway: i.raceway, wires: i.wires.map(toPull) });
    return isPullError(r) ? { inputs: i, error: PULL_ERROR_MESSAGES[r.error] } : { inputs: i, answer: { mode: 'size', r } };
  }
  const r = conduitFill({ raceway: i.raceway, type: i.type, compact: i.compact === 'yes', size: i.size, mode: 'count', tradeIndex: Number(i.trade) });
  return isConduitFillError(r) ? { inputs: i, error: CONDUIT_FILL_ERROR_MESSAGES[r.error] } : { inputs: i, answer: { mode: 'count', r } };
}

// ── The form ──────────────────────────────────────────────────────────────────────────────────────────────────────

const COLUMN = 'font-display text-[14px] font-semibold leading-snug text-ink';
/** A line of the list: on a phone the number and size above, the insulation and the remove button below them. */
const ROW_GRID = 'grid grid-cols-[4.5rem_minmax(0,1fr)_2.75rem] items-start gap-2 sm:grid-cols-[4.5rem_7.75rem_minmax(0,1fr)_2.5rem] sm:gap-x-2.5';

export function ConduitFillTool() {
  const [inputs, setInputs] = useState<Inputs>(DEFAULTS);
  const [result, setResult] = useState<Outcome | null>(null);
  // the drawing keeps the last pull that made sense while a field is being retyped
  const live = useMemo(() => compute(inputs), [inputs]);
  const [drawn, setDrawn] = useState<Outcome>(() => compute(DEFAULTS) as Outcome);
  if (live && live !== drawn) setDrawn(live);
  const formRef = useRef<HTMLFormElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const fieldErrors = useFieldErrors();
  const errors = errorsOf(inputs);
  const query = useMemo(() => (result ? queryOf(result.inputs) : ''), [result]);
  const { markChanged, shareUrl } = useUrlState(query, (params) => {
    const next = inputsFromQuery(params);
    setInputs(next);
    setResult(compute(next));
  });
  const stale = useLiveAnswer(inputs, DEFAULTS, compute, setResult);
  const update = (patch: Partial<Inputs>) => {
    markChanged();
    setInputs((prev) => settle({ ...prev, ...patch }));
  };
  const updateRow = (k: number, patch: Partial<WireRow>) => update({ wires: inputs.wires.map((w, j) => (j === k ? { ...w, ...patch } : w)) });
  const addRow = () => {
    const last = inputs.wires[inputs.wires.length - 1];
    update({ wires: [...inputs.wires, { n: '1', type: last.type, size: '12', width: '' }] });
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
  const o = optionsFor(inputs);
  const type = conductorType(inputs.type);
  const listErrors = inputs.wires.flatMap((_, k) => [`n${k}`, `w${k}`]).map((f) => fieldErrors.shown(f, errors[f]));
  const listError = listErrors.find((e) => e !== undefined);

  return (
    <div>
      <div className="grid gap-x-14 gap-y-9 lg:grid-cols-[minmax(0,31rem)_minmax(0,1fr)]">
        <form ref={formRef} onSubmit={onSubmit} noValidate aria-label="Conduit fill calculator">
          <div className="space-y-6">
            <Segmented
              name="mode"
              legend="Find"
              value={inputs.mode}
              options={[
                { value: 'size', label: 'Conduit size' },
                { value: 'count', label: 'How many fit' },
              ]}
              onChange={(mode) => update({ mode })}
            />
            <Field id="raceway" label="Conduit or tubing">
              <SelectInput id="raceway" words value={inputs.raceway} onChange={(raceway) => update({ raceway })}>
                {RACEWAYS.map((r) => (
                  <option key={r.id} value={r.id} data-src={SRC}>
                    {r.name}
                  </option>
                ))}
              </SelectInput>
            </Field>

            {inputs.mode === 'size' ? (
              <fieldset>
                <legend className="sr-only">Wires to pull</legend>
                <div className={ROW_GRID} aria-hidden="true">
                  <span className={COLUMN}>Wires</span>
                  <span className={COLUMN}>Size</span>
                  <span className={clsx(COLUMN, 'hidden sm:block')}>Type</span>
                </div>
                <div className="mt-2 space-y-4 sm:space-y-2.5">
                  {inputs.wires.map((w, k) => {
                    const cable = w.type === 'cable';
                    return (
                      <div key={k} className={ROW_GRID} data-src="input">
                        <div>
                          <label htmlFor={`n${k}`} className="sr-only">
                            How many wires of kind {k + 1}
                          </label>
                          <TextInput id={`n${k}`} value={w.n} onChange={(n) => updateRow(k, { n })} onBlur={() => fieldErrors.touch(`n${k}`)} error={fieldErrors.shown(`n${k}`, errors[`n${k}`])} describedById={listError ? 'wires-error' : undefined} inputMode="numeric" className="!px-2.5" />
                        </div>
                        <div className="col-span-2 sm:col-span-1">
                          <label htmlFor={cable ? `w${k}` : `s${k}`} className="sr-only">
                            {cable ? `Width of cable ${k + 1}, inches` : `Size of wire ${k + 1}`}
                          </label>
                          {cable ? (
                            <TextInput id={`w${k}`} value={w.width} onChange={(width) => updateRow(k, { width })} onBlur={() => fieldErrors.touch(`w${k}`)} error={fieldErrors.shown(`w${k}`, errors[`w${k}`])} describedById={listError ? 'wires-error' : 'wires-hint'} />
                          ) : (
                            <SelectInput id={`s${k}`} words value={w.size} onChange={(size) => updateRow(k, { size })}>
                              {pullSizes(w.type).map((s) => (
                                <option key={s} value={s} data-size={s}>
                                  {sizeLabel(w.type, s)}
                                </option>
                              ))}
                            </SelectInput>
                          )}
                        </div>
                        <div className="col-span-2 sm:col-span-1">
                          <label htmlFor={`t${k}`} className="sr-only">
                            Type of wire {k + 1}
                          </label>
                          <SelectInput id={`t${k}`} words value={w.type} onChange={(t) => updateRow(k, { type: t })}>
                            {PULL_KINDS.map((x) => (
                              <option key={x.id} value={x.id} data-src={SRC}>
                                {x.label}
                              </option>
                            ))}
                          </SelectInput>
                        </div>
                        {inputs.wires.length > 1 && (
                          <button
                            type="button"
                            onClick={() => update({ wires: inputs.wires.filter((_, j) => j !== k) })}
                            aria-label={`Remove wire ${k + 1}`}
                            className="flex h-11 w-11 items-center justify-center sm:w-10 rounded-[6px] text-ink hover:bg-[#f4f1ed] focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink"
                          >
                            <svg aria-hidden="true" viewBox="0 0 14 14" width="14" height="14">
                              <path d="M2 2 12 12M12 2 2 12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                            </svg>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
                {listError && (
                  <p id="wires-error" className="mt-2 text-[14px] font-semibold leading-snug text-ink">
                    {listError}
                  </p>
                )}
                {!listError && inputs.wires.some((w) => w.type === 'cable') && (
                  <p id="wires-hint" className="mt-2 text-[14px] leading-snug text-[#555555]">
                    For a cable, enter its wider side in inches as its size.
                  </p>
                )}
                {inputs.wires.length < PULL_LIMITS.kinds && (
                  <button type="button" onClick={addRow} className={clsx(BUTTON_SECONDARY, 'mt-3 !h-10')}>
                    Add another wire
                  </button>
                )}
              </fieldset>
            ) : (
              <>
                <Field id="type" label="Wire insulation">
                  <SelectInput id="type" words value={inputs.type} onChange={(t) => update({ type: t })}>
                    {CONDUCTOR_TYPES.map((t) => (
                      <option key={t.id} value={t.id} data-src={SRC}>
                        {t.label}
                      </option>
                    ))}
                  </SelectInput>
                </Field>
                <div className="grid grid-cols-2 gap-x-5">
                  <Field id="size" label="Wire size">
                    <SelectInput id="size" value={inputs.size} onChange={(size) => update({ size })}>
                      {o.sizes.map((s) => (
                        <option key={s} value={s} data-size={s}>
                          {formatSize(s as SizeKey)}
                        </option>
                      ))}
                    </SelectInput>
                  </Field>
                  <Field id="trade" label="Trade size (metric)">
                    <SelectInput id="trade" value={inputs.trade} onChange={(trade) => update({ trade })}>
                      {o.trades.map((k) => (
                        <option key={k} value={k} data-src={SRC}>
                          {TRADE_SIZES[Number(k)].trade} ({TRADE_SIZES[Number(k)].metric})
                        </option>
                      ))}
                    </SelectInput>
                  </Field>
                </div>
                {type.compactGroup && (
                  <Segmented
                    name="compact"
                    legend="Stranding"
                    value={inputs.compact}
                    options={[
                      { value: 'no', label: 'Concentric' },
                      { value: 'yes', label: 'Compact' },
                    ]}
                    onChange={(compact) => update({ compact })}
                  />
                )}
              </>
            )}
          </div>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button type="submit" className={BUTTON_PRIMARY}>
              Calculate
            </button>
            <button type="button" onClick={onReset} className={BUTTON_SECONDARY}>
              Reset
            </button>
          </div>
        </form>

        {'answer' in drawn && <Preview answer={drawn.answer} />}
      </div>

      {result && stale && <StaleNote />}
      {result && 'error' in result && (
        <p role="alert" className="mt-8 max-w-[38rem] border-t-2 border-ink pt-6 text-[17px] font-semibold text-ink">
          {result.error}
        </p>
      )}
      {result && 'answer' in result && <Result answer={result.answer} headingRef={headingRef} shareUrl={shareUrl} />}
    </div>
  );
}

// ── The conduit cut open ──────────────────────────────────────────────────────────────────────────────────────────

const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
/** "three", "Three" or 24: a count in front of a wire size reads better as a word. */
function Count({ n, capital = false }: { n: number; capital?: boolean }) {
  const word = WORDS[n];
  if (!word) return <Num v={n} src="input" />;
  return <>{capital ? word[0].toUpperCase() + word.slice(1) : word}</>;
}

/** "three 3 AWG THHN", "two 12/2 NM-B cables", "two cables 0.41 in wide" */
function Named({ x, capital }: { x: PullRoom; capital?: boolean }) {
  return x.kind.id === 'nm' ? (
    <>
      <Count n={x.n} capital={capital} /> {x.size} {x.kind.short}
      {x.n > 1 && 's'}
    </>
  ) : x.size === null ? (
    <>
      <Count n={x.n} capital={capital} /> {x.n === 1 ? 'cable' : 'cables'} <Val v={x.widthIn as number} unit="in" src="input" /> wide
    </>
  ) : (
    <>
      <Count n={x.n} capital={capital} /> <Size s={x.size as SizeKey} /> {x.kind.short}
    </>
  );
}
function NamedList({ rooms, capital = false }: { rooms: PullRoom[]; capital?: boolean }) {
  return (
    <>
      {rooms.map((x, i) => (
        <span key={i}>
          {i > 0 && (i === rooms.length - 1 ? ' and ' : ', ')}
          <Named x={x} capital={capital && i === 0} />
        </span>
      ))}
    </>
  );
}

/** The metal's diameter in the drawing: Table 8's, or for compact strands a solid circle of the same area. */
const metalOf = (size: string, compact: boolean) => (compact ? Math.sqrt(areaCmil(size as SizeKey)) / 1000 : (table8Row(size as SizeKey)?.od_in ?? null));

/** A kind of wire as the drawing takes it: compact wire, nearly all of it aluminum, in aluminum. */
const cutOf = (x: PullRoom): CutWires => (x.kind.id === 'nm' ? nmCut(x.n, x.size as string) : { n: x.n, od: x.od, cu: x.metal, aluminum: x.kind.id.endsWith('-compact') });

function Preview({ answer }: { answer: Answer }) {
  const { r } = answer;
  const short = RACEWAY_NAMES[r.raceway.id].prose;
  let cut: { trade: string; wires: CutWires[] } | null = null;
  let said: ReactNode;
  let more: ReactNode = null;
  let note = 'Drawn to scale';
  if (answer.mode === 'count') {
    const c = answer.r;
    const cell = c.cell;
    if (!cell) return null;
    const t = CONDUCTOR_TYPES.find((x) => x.label === c.typeLabel || `compact ${x.compactLabel}` === c.typeLabel);
    const od = t ? wireDiameter(t.id, c.size, c.compact) : null;
    if (od !== null) cut = { trade: cell.trade.trade, wires: [{ n: cell.max, od, cu: metalOf(c.size, c.compact), aluminum: c.compact }] };
    said = (
      <span data-src={SRC}>
        {cell.max === 0 ? 'No' : <Num v={cell.max} src={SRC} />} {cell.max === 1 ? 'wire' : 'wires'} of <Size s={c.size as SizeKey} /> {cell.max === 1 ? 'fits' : 'fit'} in {cell.trade.trade} {short}
      </span>
    );
    more = <>The most {c.typeLabel} wires Annex C allows.</>;
  } else {
    const p = answer.r;
    const at = p.smallest ?? p.cells[p.cells.length - 1];
    if (p.smallest)
      cut = {
        trade: at.trade.trade,
        wires: [...p.rooms].sort((a, b) => b.od - a.od).map(cutOf),
      };
    if (cut?.wires.some((w) => w.cable && w.cable.heightIn !== null)) note = 'Drawn to scale. A flat cable counts as the whole circle.';
    said = p.smallest ? (
      <span data-src={SRC}>
        <span className="whitespace-nowrap">Trade size {at.trade.trade}</span> <span className={clsx(short.length < 18 && 'whitespace-nowrap')}>{short}</span>
      </span>
    ) : (
      <>No {short} is large enough</>
    );
    more = (
      <>
        for <NamedList rooms={p.rooms} />
        {p.smallest && at.percent !== null && (
          <>
            . {p.wires === 1 ? 'It fills' : 'They fill'} <Val v={shownPercent(at.percent)} unit="%" src={PULL_CALC} format={{ upTo: 1 }} /> of the inside; the limit is{' '}
            <Val v={p.limit} unit="%" src={SRC} />
          </>
        )}
        .
      </>
    );
  }
  const inside = cut ? insideDiameter(r.raceway.id, cut.trade) : null;
  return (
    <figure className="grid min-w-0 grid-cols-[8.5rem_minmax(0,1fr)] items-center gap-x-5 gap-y-5 border-t-2 border-ink pt-6 sm:grid-cols-[15rem_minmax(0,1fr)] sm:gap-x-9 lg:grid-cols-[minmax(0,17rem)] lg:content-center lg:border-t-0 lg:pt-0 xl:grid-cols-[19rem_minmax(0,1fr)]">
      {cut && inside !== null ? (
        <ConduitCut
          key={JSON.stringify([r.raceway.id, cut])}
          id="pull-cut"
          racewayId={r.raceway.id}
          trade={cut.trade}
          insideIn={inside}
          wires={cut.wires}
          label={`A trade size ${cut.trade} ${short} cut across, with the wires lying in it, to scale`}
        />
      ) : (
        <div className="aspect-square w-full rounded-full border-[6px] border-[#57514c]" aria-hidden="true" />
      )}
      <figcaption role="status" className="min-w-0">
        <span className="block text-balance font-display text-[24px] font-extrabold leading-[1.1] tracking-[-0.025em] text-ink sm:text-[34px] xl:text-[40px]">{said}</span>
        <span className="mt-2 block max-w-[24rem] text-[15.5px] leading-[1.5] text-ink sm:text-[17px]">{more}</span>
        {cut && <span className="mt-3 block text-[13.5px] text-cut-muted">{note}</span>}
      </figcaption>
    </figure>
  );
}

// ── The answer ────────────────────────────────────────────────────────────────────────────────────────────────────

const BIG = 'mt-2 font-mono text-[34px] font-medium leading-none tracking-[-0.02em] text-ink sm:text-[46px]';
const ROW = 'border-b border-cut-rule';
const MARKED = 'border-b border-cut-rule bg-[#f2ece4] font-semibold';

function Result({ answer, headingRef, shareUrl }: { answer: Answer; headingRef: React.RefObject<HTMLHeadingElement | null>; shareUrl: () => string }) {
  const { r } = answer;
  const parts = r.stepParts;
  return (
    <section aria-labelledby="result-heading" className={RESULT_SPLIT}>
      <div>
        <h2 id="result-heading" ref={headingRef} tabIndex={-1} className="font-display text-[15px] font-semibold text-ink focus:outline-none">
          {answer.mode === 'count' ? (
            <>
              <Size s={answer.r.size as SizeKey} /> {answer.r.typeLabel}
            </>
          ) : (
            <NamedList rooms={answer.r.rooms} capital />
          )}{' '}
          in {racewayInSentence(r.raceway.name)}
        </h2>
        {answer.mode === 'count' ? <CountTable r={answer.r} /> : <PullTable r={answer.r} />}
      </div>
      <div className={RESULT_WORK}>
        <div className="mt-6 max-w-[38rem] space-y-3 text-[17px] leading-[1.65] text-ink">
          {parts.map((p, k) => (
            <p key={k} data-src={answer.mode === 'size' && !answer.r.oneSize ? PULL_CALC : k === parts.length - 1 ? SRC : CALC}>
              <ValText parts={p} />
            </p>
          ))}
          {answer.mode === 'size' && <Jam r={answer.r} />}
        </div>
        <p className="mt-8 max-w-[38rem] border-t border-cut-rule pt-4 text-[15px] leading-[1.6] text-[#333333]" data-src={SRC}>
          A nipple of up to <Val v={FILL_NOTES.nippleMaxIn} unit="in" src={SRC} /> between boxes may be filled to <Val v={FILL_NOTES.nipplePercent} unit="%" src={SRC} />. More than three wires that carry
          current lower each other&apos;s ampacity:{' '}
          <Link href="/guides/conduit-fill-chart#current" className={LINK}>
            how many may carry current
          </Link>
          .{' '}
          <Link href="/methodology#conduit-fill-method" className={LINK}>
            How the calculator works
          </Link>
          .
        </p>
      </div>
      <ResultActions shareUrl={shareUrl} />
    </section>
  );
}

/** Three wires of one size in a conduit about three times as wide can lock side by side (Table 1's informational note). */
function Jam({ r }: { r: PullResult }) {
  if (r.wires !== 3 || r.rooms.length !== 1 || !r.smallest) return null;
  const inside = insideDiameter(r.raceway.id, r.smallest.trade.trade);
  const ratio = inside === null ? null : inside / r.rooms[0].od;
  if (ratio === null || ratio < FILL_NOTES.jamLow || ratio > FILL_NOTES.jamHigh) return null;
  return (
    <p data-src={SRC}>
      <strong>These three can jam on the pull.</strong> The inside is <Num v={ratio} src={FILL_AREA_CALC} format={{ fixed: 2 }} /> times as wide as one wire, and between <Num v={FILL_NOTES.jamLow} src={SRC} />{' '}
      and <Num v={FILL_NOTES.jamHigh} src={SRC} /> three can lock side by side. The next trade size avoids it.
    </p>
  );
}

const TH = 'py-2 text-left font-semibold';

function CountTable({ r }: { r: ConduitFillResult }) {
  return (
    <>
      {r.cell && (
        <>
          <p className={BIG} data-src={SRC}>
            <Num v={r.cell.max} src={SRC} />
          </p>
          <p className="mt-2 text-[17px] text-ink">
            {r.cell.max === 1 ? 'conductor fits' : 'conductors fit'} in trade size {r.cell.trade.trade} ({r.cell.trade.metric})
          </p>
        </>
      )}
      <div className="mt-6 max-w-[38rem] overflow-x-auto">
        <table className="w-full border-collapse text-[15px]" data-src={SRC}>
          <caption className="sr-only">Annex C Table {r.table}: the most conductors in each trade size</caption>
          <thead>
            <tr className="border-b-2 border-ink">
              <th scope="col" className={clsx(TH, 'pr-4')}>
                Trade size (metric)
              </th>
              <th scope="col" className={clsx(TH, 'pl-4 !text-right')}>
                Most conductors
              </th>
            </tr>
          </thead>
          <tbody>
            {r.row.map((c) => (
              <tr key={c.tradeIndex} className={r.cell?.tradeIndex === c.tradeIndex ? MARKED : ROW}>
                <th scope="row" className="py-2 pr-4 text-left font-normal">
                  {c.trade.trade} ({c.trade.metric})
                </th>
                <td className="whitespace-nowrap py-2 pl-4 text-right font-mono tabular-nums">
                  <Num v={c.max} src={SRC} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function PullTable({ r }: { r: PullResult }) {
  // the sizes that can't hold the wires at all tell nothing: start one below the answer, or at the largest few
  const at = r.smallest ? r.cells.indexOf(r.smallest) : r.cells.length - 1;
  const shown = r.cells.slice(Math.max(0, at - 2), Math.max(at + 4, 6));
  return (
    <>
      {r.smallest ? (
        <>
          <p className={BIG}>{r.smallest.trade.trade}</p>
          <p className="mt-2 text-[17px] text-ink" data-src={SRC}>
            trade size (metric {r.smallest.trade.metric})
            {r.smallest.most !== null && (
              <>
                ; it holds up to <Num v={r.smallest.most} src={SRC} />
              </>
            )}
          </p>
        </>
      ) : (
        <p className="mt-3 font-display text-[24px] font-semibold leading-tight text-ink sm:text-[28px]" data-src={SRC}>
          No trade size holds {r.wires === 1 ? 'it' : 'them'}.
        </p>
      )}
      <div className="mt-6 max-w-[38rem] overflow-x-auto">
        <table className="w-full border-collapse text-[15px]" data-src={PULL_CALC}>
          <caption className="sr-only">How full each trade size gets with these wires</caption>
          <thead>
            <tr className="border-b-2 border-ink">
              <th scope="col" className={clsx(TH, 'pr-4')}>
                Trade size (metric)
              </th>
              <th scope="col" className={clsx(TH, 'px-4 !text-right')}>
                Filled
              </th>
              <th scope="col" className={clsx(TH, 'pl-4 !text-right')}>
                {r.oneSize ? 'Holds at most' : 'Fits'}
              </th>
            </tr>
          </thead>
          <tbody>
            {shown.map((c) => (
              <tr key={c.tradeIndex} className={r.smallest?.tradeIndex === c.tradeIndex ? MARKED : clsx(ROW, !c.fits && 'text-[#6b6560]')}>
                <th scope="row" className="py-2 pr-4 text-left font-normal">
                  {c.trade.trade} ({c.trade.metric})
                </th>
                <td className="whitespace-nowrap px-4 py-2 text-right font-mono tabular-nums">
                  {c.percent === null ? '–' : c.percent > 100 ? <>over <Val v={100} unit="%" src={PULL_CALC} /></> : <Val v={shownPercent(c.percent)} unit="%" src={PULL_CALC} format={{ fixed: 1 }} />}
                </td>
                <td className="whitespace-nowrap py-2 pl-4 text-right">{c.most !== null ? <span className="font-mono tabular-nums"><Num v={c.most} src={SRC} /></span> : c.percent === null ? '–' : c.fits ? 'yes' : 'no'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
