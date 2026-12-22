'use client';

// The landscape lighting calculator in the look (WSZ-053, moved from voltagedropcalculator.org; D-35, D-54). Every number comes
// from src/lib/calculations/lighting-run.ts: Table 8's copper resistance, the current of the lights beyond each stretch of cable,
// the drops added up. The drawing beside the form follows the fields from the start; the answer follows them too once one is
// changed (D-50) and compares the sizes and five ways to wire the same lights. A share link restores the inputs.
import { useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { clsx } from 'clsx';
import Link from '@/components/look/SiteLink';
import { Num } from '@/components/content/Num';
import { Val } from '@/components/content/Val';
import { LightWiringTable } from '@/components/look/LightWirings';
import { NightRun } from '@/components/look/NightRun';
import { ResultActions } from '@/components/look/ResultActions';
import { StaleNote } from '@/components/look/StaleNote';
import { RESULT_SPLIT, RESULT_WORK } from '@/components/look/styles';
import { BUTTON_PRIMARY, BUTTON_SECONDARY, Field, SelectInput, Segmented, TextInput, describedBy } from '@/components/look/Form';
import { focusResults, useFieldErrors, useLiveAnswer, useUrlState } from '@/lib/hooks/useCalculatorForm';
import { buildQuery, choiceParam, fieldNumber, numberParam } from '@/lib/calculations/fields';
import {
  ENGINE_ID,
  LIGHT_DECIMALS,
  LIGHT_LIMITS,
  LIGHT_MARGIN_PCT,
  LIGHT_SIZES,
  lightMinSize,
  lightRun,
  lightRunOk,
  lightShown,
  lightSizes,
  lightWirings,
  lightsAtConstantPower,
} from '@/lib/calculations/lighting-run';
import type { LightInput, LightPlacement, LightRun, LightSystem } from '@/lib/calculations/lighting-run';
import { movedLightLink } from '@/lib/moved-links';
import { formatSize } from '@/lib/verified/awg';
import type { SizeKey } from '@/lib/verified/awg';
import { LIGHTING_RULES } from '@/lib/verified/nec-411';

const CALC = `calc:${ENGINE_ID}`;
const TABLES = 'nec-ch9-t8-t9';
const RULE = LIGHTING_RULES.domain;
const AMP = 'nec-310-16';
const LIMIT = 'nec-240-4-d';
const LINK = 'text-ink underline decoration-cut-line decoration-2 underline-offset-[3px] hover:text-cut-deep';
const V2 = { fixed: LIGHT_DECIMALS };
const A3 = { sig: 3 };
const PCT = { fixed: 1 };

interface Inputs {
  system: '12' | '24';
  /** Field texts */
  supply: string;
  size: SizeKey;
  lights: string;
  watts: string;
  placement: LightPlacement;
  first: string;
  gap: string;
  lowest: string;
}

const startVolts = (system: Inputs['system']) => ({
  supply: system,
  lowest: String((Number(system) * (100 - LIGHT_MARGIN_PCT)) / 100),
});

const DEFAULTS: Inputs = { system: '12', ...startVolts('12'), size: '12', lights: '8', watts: '5', placement: 'along', first: '20', gap: '20' };

type FieldName = 'supply' | 'lowest' | 'lights' | 'watts' | 'first' | 'gap';

const within = (value: number, [lo, hi]: readonly [number, number]) => value >= lo && value <= hi;

function errorsOf(i: Inputs): Partial<Record<FieldName, string>> {
  const errors: Partial<Record<FieldName, string>> = {};
  const supply = fieldNumber(i.supply);
  const lights = fieldNumber(i.lights);
  if (!within(supply, LIGHT_LIMITS.supplyV)) errors.supply = 'From 6 V to 30 V.';
  const lowest = fieldNumber(i.lowest);
  if (!(lowest > 0 && lowest <= (errors.supply ? LIGHT_LIMITS.supplyV[1] : supply))) errors.lowest = 'Above 0 V, up to the transformer’s voltage.';
  if (!(Number.isInteger(lights) && within(lights, LIGHT_LIMITS.lights))) errors.lights = 'From 1 to 40 lights.';
  if (!within(fieldNumber(i.watts), LIGHT_LIMITS.watts)) errors.watts = 'From 0.1 W to 300 W.';
  if (!within(fieldNumber(i.first), LIGHT_LIMITS.firstFt)) errors.first = 'From 1 ft to 1,000 ft.';
  if (i.placement === 'along' && lights !== 1 && !within(fieldNumber(i.gap), LIGHT_LIMITS.gapFt)) errors.gap = 'From 1 ft to 500 ft.';
  return errors;
}

interface Computed {
  inputs: Inputs;
  run: LightRun;
  lowestV: number;
}

function compute(inputs: Inputs): Computed | null {
  if (Object.keys(errorsOf(inputs)).length > 0) return null;
  const run = lightRun({
    system: Number(inputs.system) as LightSystem,
    supplyV: fieldNumber(inputs.supply),
    size: inputs.size,
    placement: inputs.placement,
    lights: fieldNumber(inputs.lights),
    watts: fieldNumber(inputs.watts),
    firstFt: fieldNumber(inputs.first),
    gapFt: fieldNumber(inputs.gap),
  });
  return run ? { inputs, run, lowestV: fieldNumber(inputs.lowest) } : null;
}

function inputsFromQuery(params: URLSearchParams): Inputs {
  const system = choiceParam(params, 'system', ['12', '24'] as Inputs['system'][]) ?? DEFAULTS.system;
  const start = startVolts(system);
  return {
    system,
    supply: numberParam(params, 'supply') ?? start.supply,
    size: choiceParam(params, 'size', LIGHT_SIZES) ?? DEFAULTS.size,
    lights: numberParam(params, 'lights') ?? DEFAULTS.lights,
    watts: numberParam(params, 'watts') ?? DEFAULTS.watts,
    placement: choiceParam(params, 'placement', ['along', 'end'] as LightPlacement[]) ?? DEFAULTS.placement,
    first: numberParam(params, 'first') ?? DEFAULTS.first,
    gap: numberParam(params, 'gap') ?? DEFAULTS.gap,
    lowest: numberParam(params, 'lowest') ?? start.lowest,
  };
}

function SizeName({ size }: { size: SizeKey }) {
  return (
    <span data-size={size} className="whitespace-nowrap">
      {formatSize(size)}
    </span>
  );
}

export function LandscapeLightingTool() {
  const [inputs, setInputs] = useState<Inputs>(DEFAULTS);
  const [result, setResult] = useState<Computed | null>(null);
  // the drawing keeps the last run that made sense while a field is being retyped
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
    return buildQuery({
      system: i.system,
      supply: i.supply,
      size: i.size,
      lights: i.lights,
      watts: i.watts,
      placement: i.placement,
      first: i.first,
      gap: i.placement === 'along' ? i.gap : null,
      lowest: i.lowest,
    });
  }, [result]);
  const { markChanged, shareUrl } = useUrlState(query, (params) => {
    const next = inputsFromQuery(movedLightLink(params));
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
  const along = inputs.placement === 'along';
  const { run, lowestV } = drawn;

  return (
    <div>
      <div className="grid gap-x-12 gap-y-7 lg:grid-cols-[minmax(0,25rem)_minmax(0,1fr)]">
        <form ref={formRef} onSubmit={onSubmit} noValidate aria-label="Landscape lighting voltage drop calculator" className="order-2 lg:order-1">
          <div className="grid grid-cols-2 gap-x-5 gap-y-5">
            <Segmented
              name="system"
              legend="System"
              value={inputs.system}
              options={[
                { value: '12', label: <Val v={12} unit="V" src={CALC} /> },
                { value: '24', label: <Val v={24} unit="V" src={CALC} /> },
              ]}
              onChange={(system) => update({ system, ...startVolts(system) })}
            />
            <Field id="supply" label="Transformer tap, volts" error={shown('supply')}>
              <TextInput {...text('supply')} />
            </Field>
            <Field id="lights" label="Lights" error={shown('lights')}>
              <TextInput {...text('lights')} inputMode="numeric" />
            </Field>
            <Field id="watts" label="Watts each" error={shown('watts')}>
              <TextInput {...text('watts')} />
            </Field>
            <Field id="size" label="Copper wire">
              <SelectInput id="size" value={inputs.size} onChange={(size) => update({ size: size as SizeKey })}>
                {LIGHT_SIZES.map((s) => (
                  <option key={s} value={s} data-size={s}>
                    {formatSize(s)}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <Field id="lowest" label="Lowest volts at a light" error={shown('lowest')}>
              <TextInput {...text('lowest')} />
            </Field>
            <div className="col-span-2">
              <Segmented
                name="placement"
                legend="The lights stand"
                value={inputs.placement}
                options={[
                  { value: 'along', label: 'Along the cable' },
                  { value: 'end', label: 'All at its end' },
                ]}
                onChange={(placement) => update({ placement })}
              />
            </div>
            <Field id="first" label={along ? 'Feet to the first light' : 'Feet to the lights'} error={shown('first')}>
              <TextInput {...text('first')} />
            </Field>
            {along && (
              <Field id="gap" label="Feet between lights" error={shown('gap')}>
                <TextInput {...text('gap')} />
              </Field>
            )}
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button type="submit" className={BUTTON_PRIMARY}>
              Calculate
            </button>
            <button type="button" onClick={onReset} className={BUTTON_SECONDARY}>
              Reset
            </button>
          </div>
        </form>

        <figure className="order-1 min-w-0 lg:order-2">
          <NightRun run={run} lowestV={lowestV} />
          <figcaption className="mt-3 max-w-[40rem] text-[15px] leading-[1.55] text-cut-caption" data-src={CALC}>
            Each light hangs at the voltage it gets, and the cable is thicker where it carries more current. A light under your lowest voltage is
            drawn unlit; that field starts <Val v={LIGHT_MARGIN_PCT} unit="%" src={CALC} /> under the system&apos;s voltage, and the data sheet of
            your lights may name another limit.
          </figcaption>
        </figure>
      </div>

      {result && stale && <StaleNote />}
      {result && <Result result={result} headingRef={headingRef} shareUrl={shareUrl} />}
      {result && <FiveWays input={result.run.input} />}
    </div>
  );
}

/** What the answer means for the reader's lowest voltage, and what to change when the run misses it. */
function Verdict({ run, lowestV }: { run: LightRun; lowestV: number }) {
  const input = run.input;
  const best = lightMinSize(input, lowestV);
  const many = input.lights > 1;
  const lowest = <Val v={lowestV} unit="V" src="input" />;
  const tapV = lightShown(lowestV + run.dropV);
  const more = best ? (
    <>
      <strong>
        <SizeName size={best.input.size} />
      </strong>{' '}
      is the thinnest size that keeps {many ? 'every light' : 'it'} at {lowest} or more: {many ? 'the last one' : 'it'} gets{' '}
      <Val v={best.last.volts} unit="V" src={CALC} format={V2} />.
    </>
  ) : (
    <>
      No size up to <SizeName size={LIGHT_SIZES[LIGHT_SIZES.length - 1]} /> keeps {many ? 'every light' : 'it'} at {lowest}.{' '}
      {many ? 'Split the lights over more cables' : 'Shorten the cable'}
      {input.system === 12 && (
        <>
          {' '}
          or use a <Val v={24} unit="V" src={CALC} /> system
        </>
      )}
      .
    </>
  );
  if (run.overSupply) {
    return (
      <>
        <strong>This cable can&apos;t feed these lights.</strong> The drop would be larger than the <Val v={input.supplyV} unit="V" src="input" />{' '}
        supply. {more}
      </>
    );
  }
  if (!run.carries) {
    return (
      <>
        <strong>
          <SizeName size={input.size} /> is too thin for this current.
        </strong>{' '}
        The lights draw <Val v={run.totalAmps} unit="A" src={CALC} format={A3} />, and the size may carry <Val v={run.limitA} unit="A" src={CALC} />.{' '}
        {more}
      </>
    );
  }
  if (!lightRunOk(run, lowestV)) {
    return (
      <>
        <strong>That is under your {lowest}.</strong> {more}
        {tapV <= LIGHTING_RULES.wetAcV && (
          <>
            {' '}
            On this wire it takes <Val v={tapV} unit="V" src={CALC} format={V2} /> at the transformer to lift it to {lowest}.
          </>
        )}
      </>
    );
  }
  return (
    <>
      <strong>That meets your {lowest}.</strong>{' '}
      {many && run.input.placement === 'along' ? (
        <>
          The first light gets <Val v={run.first.volts} unit="V" src={CALC} format={V2} />,{' '}
          <Val v={lightShown(run.first.volts) - lightShown(run.last.volts)} unit="V" src={CALC} format={V2} /> more than the last.
        </>
      ) : null}{' '}
      {best && best.input.size !== input.size && (
        <>
          <SizeName size={best.input.size} /> would do too, with <Val v={best.last.volts} unit="V" src={CALC} format={V2} />
          {many ? ' at the last light' : ''}.
        </>
      )}
    </>
  );
}

function Row({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <tr className="border-b border-cut-rule first:border-t-2 first:border-t-ink">
      <th scope="row" className="py-2 pr-4 text-left font-normal">
        {label}
      </th>
      <td className="whitespace-nowrap py-2 pl-4 text-right font-figures tabular-nums">{children}</td>
    </tr>
  );
}

const HEAD = 'border-b border-ink py-2 text-right align-bottom text-[13.5px] font-semibold leading-tight text-[#2b2b2b]';
const CELL = 'whitespace-nowrap border-b border-cut-rule py-1.5 text-right font-figures text-[15px] tabular-nums';

function Result({
  result,
  headingRef,
  shareUrl,
}: {
  result: Computed;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  shareUrl: () => string;
}) {
  const { run, lowestV } = result;
  const input: LightInput = run.input;
  const many = input.lights > 1;
  const along = many && input.placement === 'along';
  const last = many ? 'the last light' : 'the light';
  const steady = lightsAtConstantPower(input);
  const steadyLast = steady ? lightShown(steady[steady.length - 1]) : null;
  const system = <Val v={input.system} unit="V" src="input" />;
  // Table 310.16 has no 60 °C ampacity for these two; 240.4(D) sets their continuous load
  const thin = input.size === '18' || input.size === '16';

  return (
    <section aria-labelledby="result-heading" className={RESULT_SPLIT}>
      <div>
        <h2 id="result-heading" ref={headingRef} tabIndex={-1} className="font-display text-[15px] font-semibold text-ink focus:outline-none">
          {many ? <Num v={input.lights} src="input" /> : 'One'} {many ? 'lights' : 'light'} of <Val v={input.watts} unit="W" src="input" /> on{' '}
          <SizeName size={input.size} /> copper, <Val v={run.cableFt} unit="ft" src={CALC} format={{ upTo: 1 }} /> of cable
        </h2>
        <div className="mt-3 flex flex-wrap items-end gap-x-8 gap-y-3">
          <p>
            <span className="block font-mono text-[34px] font-medium leading-none tracking-[-0.02em] text-ink sm:text-[46px]">
              {run.overSupply ? <Val v={0} unit="V" src={CALC} /> : <Val v={run.last.volts} unit="V" src={CALC} format={V2} />}
            </span>
            <span className="mt-2 block text-[15px] text-cut-muted">at {last}</span>
          </p>
          {!run.overSupply && (
            <p>
              <span className="block font-mono text-[22px] font-medium leading-none tracking-[-0.02em] text-ink sm:text-[26px]">
                <Val v={run.dropPct} unit="%" src={CALC} format={PCT} />
              </span>
              <span className="mt-2 block text-[15px] text-cut-muted">
                below the <Val v={input.supplyV} unit="V" src="input" /> supply
              </span>
            </p>
          )}
        </div>
        <p className="mt-4 max-w-[38rem] text-[17px] leading-[1.6] text-ink">
          <Verdict run={run} lowestV={lowestV} />
        </p>

        <table className="mt-6 w-full max-w-[38rem] border-collapse text-[15px]" data-src={CALC}>
          <caption className="sr-only">The run&apos;s values</caption>
          <tbody>
            <Row label="Current from the transformer">
              <Val v={run.totalAmps} unit="A" src={CALC} format={A3} />
            </Row>
            <Row
              label={
                thin ? (
                  <>What the size may carry for hours, NEC 240.4(D)</>
                ) : (
                  <>
                    What the size may carry, Table 310.16, <Val v={60} unit="°C" src={AMP} />
                  </>
                )
              }
            >
              <Val v={run.limitA} unit="A" src={thin ? LIMIT : AMP} />
            </Row>
            <Row
              label={
                <>
                  Transformer voltage that gives {last} {system}
                </>
              }
            >
              <Val v={run.supplyNeededV} unit="V" src={CALC} format={V2} />
            </Row>
            <Row label="Lost as heat in the cable">
              <Val v={run.lossW} unit="W" src={CALC} format={A3} />
            </Row>
          </tbody>
        </table>

        {along && (
          <>
            <h3 className="mt-7 font-display text-[16px] font-semibold text-ink">
              Each light
              {run.lights.some((l) => lightShown(l.volts) < lowestV) && (
                <span className="font-normal text-cut-muted">, a ring where it is under your lowest</span>
              )}
            </h3>
            <ol
              className="mt-2 max-w-[38rem] columns-2 gap-x-8 border-t border-ink pt-2 font-figures text-[14px] tabular-nums sm:columns-3"
              data-src={CALC}
            >
              {run.lights.map((light, k) => (
                <li key={k} className="flex items-center gap-2 py-[3px]">
                  <svg viewBox="0 0 10 10" width="9" height="9" aria-hidden="true" className="shrink-0">
                    <circle cx={5} cy={5} r={4} fill={lightShown(light.volts) >= lowestV ? '#111111' : 'none'} stroke="#111111" strokeWidth={1.4} />
                  </svg>
                  <span className="text-cut-muted">
                    <Val v={light.ft} unit="ft" src={CALC} format={{ upTo: 1 }} />
                  </span>
                  <span className="ml-auto text-ink">
                    <Val v={Math.max(0, light.volts)} unit="V" src={CALC} format={V2} />
                    {lightShown(light.volts) < lowestV && <span className="sr-only">, below your lowest</span>}
                  </span>
                </li>
              ))}
            </ol>
          </>
        )}
      </div>

      <div className={RESULT_WORK}>
        <table
          className="mt-8 w-full max-w-[40rem] border-collapse text-[15px] [border-bottom:2px_solid_#111111] [border-top:3px_double_#111111]"
          data-src={CALC}
        >
          <caption className="pb-2 text-left font-display text-[16px] font-semibold text-ink">The same lights on each size</caption>
          <thead>
            <tr>
              <th scope="col" className={clsx(HEAD, '!text-left')}>
                Copper
              </th>
              <th scope="col" className={HEAD}>
                {many ? 'Last light' : 'The light'}
              </th>
              <th scope="col" className={HEAD}>
                Below supply
              </th>
              <th scope="col" className={HEAD}>
                Meets <Val v={lowestV} unit="V" src="input" />
              </th>
            </tr>
          </thead>
          <tbody>
            {lightSizes(input).map((s) => {
              const chosen = s.input.size === input.size;
              return (
                <tr key={s.input.size} className={clsx(chosen && 'bg-[#f5e3d3]')}>
                  <th scope="row" className={clsx(CELL, '!pl-1.5 !text-left', chosen ? 'font-bold' : 'font-medium')}>
                    <SizeName size={s.input.size} />
                  </th>
                  <td className={clsx(CELL, chosen && 'font-bold')}>
                    <Val v={Math.max(0, s.last.volts)} unit="V" src={CALC} format={V2} />
                  </td>
                  <td className={clsx(CELL, chosen && 'font-bold')}>
                    <Val v={Math.min(100, s.dropPct)} unit="%" src={CALC} format={PCT} />
                  </td>
                  <td className={clsx(CELL, '!pr-1.5 !font-display max-sm:!whitespace-normal max-sm:leading-snug')}>
                    {!s.carries ? 'too thin for the current' : lightRunOk(s, lowestV) ? 'yes' : 'no'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <div className="mt-6 max-w-[40rem] space-y-3 text-[16.5px] leading-[1.6] text-ink" data-src={CALC}>
          <p>
            <strong>Each light</strong> draws <Val v={input.watts} unit="W" src="input" /> ÷ {system} ={' '}
            <Val v={run.ampsEach} unit="A" src={CALC} format={A3} />.
          </p>
          <p>
            <strong>The cable</strong> has 2 × <Val v={run.ohmsPerKft} unit="Ω" src={TABLES} /> ÷ <Val v={1000} unit="ft" src={TABLES} /> ={' '}
            <Val v={run.loopOhmsPerFt} unit="Ω" src={CALC} format={{ upTo: 6 }} /> in every foot, out and back (NEC Chapter 9 Table 8).
          </p>
          <p>
            <strong>{many ? 'The last light' : 'The light'}</strong> loses <Val v={run.ampsEach} unit="A" src={CALC} format={A3} /> ×{' '}
            <Val v={run.loopOhmsPerFt} unit="Ω" src={CALC} format={{ upTo: 6 }} /> × <Num v={run.lightFeet} src={CALC} format={{ upTo: 1 }} /> ≈{' '}
            <Val v={run.dropV} unit="V" src={CALC} format={V2} />
            {many ? (
              <>
                , where <Num v={run.lightFeet} src={CALC} format={{ upTo: 1 }} /> is the lights&apos; distances in feet, added up: each light&apos;s
                current crosses all the cable between it and the transformer.
              </>
            ) : (
              '.'
            )}
          </p>
          {steadyLast !== null && steadyLast !== lightShown(run.last.volts) && !run.overSupply && (
            <p>
              <strong>LED drivers that hold their watts</strong> draw more as the voltage falls. With such drivers {last} would get{' '}
              <Val v={steadyLast} unit="V" src={CALC} format={V2} />.
            </p>
          )}
          {steady === null && !run.overSupply && (
            <p>
              <strong>LED drivers that hold their watts</strong> would draw more and more over this cable and never settle, so expect them to flicker
              or shut off.
            </p>
          )}
          {run.totalAmps > LIGHTING_RULES.outputA && (
            <p data-src={RULE}>
              <strong>Split the lights over two outputs.</strong> NEC 411.4 (2023) has each output of the power supply rated for at most{' '}
              <Val v={LIGHTING_RULES.outputA} unit="A" src={RULE} />.
            </p>
          )}
          {Math.max(input.supplyV, run.supplyNeededV) > LIGHTING_RULES.wetAcV && (
            <p data-src={RULE}>
              <strong>Mind the voltage limit.</strong> NEC 411.3 (2023) stops at <Val v={LIGHTING_RULES.acV} unit="V" src={RULE} /> AC, and at{' '}
              <Val v={LIGHTING_RULES.wetAcV} unit="V" src={RULE} /> AC or <Val v={LIGHTING_RULES.wetDcV} unit="V" src={RULE} /> DC where wet contact
              is likely.
            </p>
          )}
          <p className="border-t border-cut-rule pt-3 text-[15px] text-[#333333]">
            Assumed: stranded copper at <Val v={75} unit="°C" src={TABLES} />, every light the same.{' '}
            <Link href="/methodology#low-voltage-lighting" className={LINK}>
              How these values are calculated
            </Link>
            .
          </p>
        </div>
      </div>
      <ResultActions shareUrl={shareUrl} />
    </section>
  );
}

/** The lights of a run along the cable, fed five ways; nothing for a run the five ways don't apply to. */
function FiveWays({ input }: { input: LightInput }) {
  const wirings = lightWirings(input);
  if (!wirings) return null;
  return (
    <LightWiringTable
      id="result-wirings"
      className="mt-12"
      results={wirings}
      caption={
        <>
          The same <Num v={input.lights} src="input" /> lights on <SizeName size={input.size} />, wired five ways
        </>
      }
    />
  );
}
