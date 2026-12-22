'use client';

// The voltage drop calculator in the look (WSZ-006b; rebuilt on NEC Chapter 9 in WSZ-050, when voltagedropcalculator.org
// moved here; D-35, D-54). Every number comes from src/lib/calculations/nec-voltage-drop.ts: Table 8's resistance on DC,
// Table 9's resistance and reactance on AC with the reader's power factor or the worst case, k = 2 on DC and single-phase
// and √3 on three-phase, the sets in parallel dividing the drop, Table 310.16 and 240.4(D) for the ampacity check. A load
// in watts becomes amperes through the power engine. The answer follows the inputs (D-50) and explains each number; a
// share link restores the inputs and the result.
import { useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { clsx } from 'clsx';
import Link from '@/components/look/SiteLink';
import { Num } from '@/components/content/Num';
import { Val } from '@/components/content/Val';
import { ResultActions } from '@/components/look/ResultActions';
import { RunBars } from '@/components/look/RunBars';
import { RunProfile } from '@/components/look/RunProfile';
import { StaleNote } from '@/components/look/StaleNote';
import { RESULT_STEPS } from '@/components/look/styles';
import {
  BUTTON_PRIMARY,
  BUTTON_SECONDARY,
  Field,
  FIELD_HINT,
  FIELD_LABEL,
  SelectInput,
  Segmented,
  TextInput,
  describedBy,
} from '@/components/look/Form';
import { focusResults, useFieldErrors, useLiveAnswer, useUrlState } from '@/lib/hooks/useCalculatorForm';
import { buildQuery, choiceParam, fieldNumber, numberParam } from '@/lib/calculations/fields';
import { decimalsAtSig } from '@/lib/calculations/format';
import { ENGINE_ID as POWER_ENGINE, fromRealPower, isPowerError } from '@/lib/calculations/power';
import { fahrenheitToCelsius } from '@/lib/calculations/resistance';
import { parallelEquivalent } from '@/lib/calculations/voltage-drop';
import {
  ENGINE_ID,
  NEC_AMPS_MAX,
  NEC_LENGTH_MAX_FT,
  NEC_LENGTH_MIN_FT,
  NEC_PARALLEL_MIN,
  NEC_PF_DEFAULT,
  NEC_PF_MIN,
  NEC_QUICK_VOLTS,
  NEC_SETS,
  NEC_SIG,
  NEC_TARGET_MAX_PCT,
  NEC_TARGET_MIN_PCT,
  NEC_TEMP_MAX_C,
  NEC_TEMP_MIN_C,
  NEC_VOLTS_MAX,
  asShown,
  belowParallelMin,
  necAmpacity,
  necDrop,
  necDropSizes,
  necFactor,
  necMinSize,
  necNeighbours,
  shownRun,
  tableSig,
  terminalColumn,
} from '@/lib/calculations/nec-voltage-drop';
import type { NecAmpacity, NecCircuit, NecDrop, NecDropInput, NecSizeSearch, Terminals } from '@/lib/calculations/nec-voltage-drop';
import { movedDropLink } from '@/lib/moved-links';
import { formatSize, isKcmil } from '@/lib/verified/awg';
import type { Material, SizeKey } from '@/lib/verified/awg';
import { TERMINATION_RULES } from '@/lib/verified/nec-110-14c';
import { TABLE_8_TEMP_C, listedSolid } from '@/lib/verified/nec-ch9-table8';
import type { Raceway } from '@/lib/verified/nec-ch9-table9';
import { VOLTAGE_DROP_NOTE } from '@/lib/verified/nec-continuous-load-2023';

const CALC = `calc:${ENGINE_ID}`;
const PCALC = `calc:${POWER_ENGINE}`;
const TABLES = 'nec-ch9-t8-t9';
const AMP = 'nec-310-16';
const SMALL = 'nec-240-4-d';
const TERM = 'nec-110-14c';
const VOLTS = 'us-nominal-voltages';
const NOTE = 'nec-continuous-load';
const LINK = 'text-ink underline decoration-cut-line decoration-2 underline-offset-[3px]';
const M_PER_FT = 0.3048;
/** The informational notes' figures (2023 NEC 210.19 and 215.2(A)), read from nec-continuous-load-2023.json. */
const NOTE_FEEDER_PCT = VOLTAGE_DROP_NOTE.feederPct;
const NOTE_TOTAL_PCT = VOLTAGE_DROP_NOTE.totalPct;
const SIG = { sig: NEC_SIG };

type Mode = 'check' | 'find';
type LoadUnit = 'A' | 'W';
type LengthUnit = 'ft' | 'm';
type TempUnit = 'C' | 'F';
type YesNo = 'no' | 'yes';

interface Inputs {
  mode: Mode;
  circuit: NecCircuit;
  /** Field text */
  volts: string;
  /** Field text */
  load: string;
  loadUnit: LoadUnit;
  /** AC: the reader knows the power factor (a load in watts needs it). */
  pfKnown: YesNo;
  /** Field text */
  pf: string;
  conduit: Raceway;
  material: Material;
  size: SizeKey;
  /** DC, 18 to 8 AWG: a solid conductor. */
  solid: YesNo;
  /** Field text */
  target: string;
  sets: number;
  /** Field text */
  length: string;
  lengthUnit: LengthUnit;
  /** Field text */
  temp: string;
  tempUnit: TempUnit;
  terminals: Terminals;
}

const DEFAULTS: Inputs = {
  mode: 'check',
  circuit: 'single',
  volts: '120',
  load: '20',
  loadUnit: 'A',
  pfKnown: 'no',
  pf: String(NEC_PF_DEFAULT),
  conduit: 'pvc',
  material: 'Cu',
  size: '12',
  solid: 'no',
  target: String(NOTE_FEEDER_PCT),
  sets: 1,
  length: '100',
  lengthUnit: 'ft',
  temp: String(TABLE_8_TEMP_C),
  tempUnit: 'C',
  terminals: 'unknown',
};

const LENGTH_RANGE = {
  ft: { min: NEC_LENGTH_MIN_FT, max: NEC_LENGTH_MAX_FT },
  m: { min: 0.3, max: 1524 },
};
const TEMP_RANGE = { C: { min: NEC_TEMP_MIN_C, max: NEC_TEMP_MAX_C }, F: { min: -40, max: 194 } };

type FieldName = 'volts' | 'load' | 'pf' | 'target' | 'length' | 'temp';

const isAc = (inputs: Inputs) => inputs.circuit !== 'dc';
/** A load in watts needs the power factor for its current; a load in amperes only sharpens the result with it. */
const usesPf = (inputs: Inputs) => isAc(inputs) && (inputs.loadUnit === 'W' || inputs.pfKnown === 'yes');
const usesSolid = (inputs: Inputs) => inputs.circuit === 'dc' && (inputs.mode === 'find' || listedSolid(inputs.size));

function lengthFt(inputs: Inputs): number {
  const v = fieldNumber(inputs.length);
  return inputs.lengthUnit === 'ft' ? v : v / M_PER_FT;
}

function tempC(inputs: Inputs): number {
  const v = fieldNumber(inputs.temp);
  return inputs.tempUnit === 'C' ? v : fahrenheitToCelsius(v);
}

function errorsOf(inputs: Inputs): Partial<Record<FieldName, string>> {
  const errors: Partial<Record<FieldName, string>> = {};
  const volts = fieldNumber(inputs.volts);
  if (!(volts >= 1 && volts <= NEC_VOLTS_MAX[inputs.circuit])) {
    errors.volts =
      inputs.circuit === 'dc'
        ? 'Enter a voltage from 1 V to 1,000 V.'
        : 'Enter a voltage from 1 V to 600 V. Table 9 is for 600-volt cables.';
  }
  const load = fieldNumber(inputs.load);
  if (inputs.loadUnit === 'A' && !(load > 0 && load <= NEC_AMPS_MAX)) errors.load = 'Enter a current above 0 A, up to 10,000 A.';
  if (inputs.loadUnit === 'W' && !(load > 0)) errors.load = 'Enter a power above 0 W.';
  const pf = fieldNumber(inputs.pf);
  if (usesPf(inputs) && !(pf >= NEC_PF_MIN && pf <= 1)) errors.pf = 'Enter a power factor from 0.5 to 1.';
  const target = fieldNumber(inputs.target);
  if (inputs.mode === 'find' && !(target >= NEC_TARGET_MIN_PCT && target <= NEC_TARGET_MAX_PCT)) {
    errors.target = 'Enter a target from 0.1 % to 20 %.';
  }
  const length = fieldNumber(inputs.length);
  const lr = LENGTH_RANGE[inputs.lengthUnit];
  if (!(length >= lr.min && length <= lr.max)) {
    errors.length = inputs.lengthUnit === 'ft' ? 'Enter a length from 1 ft to 5,000 ft.' : 'Enter a length from 0.3 m to 1,524 m.';
  }
  const temp = fieldNumber(inputs.temp);
  const tr = TEMP_RANGE[inputs.tempUnit];
  if (!(temp >= tr.min && temp <= tr.max)) {
    errors.temp = inputs.tempUnit === 'C' ? 'Enter a temperature from −40 °C to 90 °C.' : 'Enter a temperature from −40 °F to 194 °F.';
  }
  return errors;
}

/** The current per phase: as entered, or from the power and power factor. */
function ampsOf(inputs: Inputs): number | null {
  const load = fieldNumber(inputs.load);
  if (inputs.loadUnit === 'A') return load;
  const r = fromRealPower({ watts: load, volts: fieldNumber(inputs.volts), circuit: inputs.circuit, pf: fieldNumber(inputs.pf) });
  return isPowerError(r) ? null : r.amps;
}

interface Shared {
  inputs: Inputs;
  ampacity: NecAmpacity;
  neighbours: NecDrop[];
}

interface CheckComputed extends Shared {
  mode: 'check';
  run: NecDrop;
  /** The one-way length at which this size reaches the notes' 3 % and 5 %, in the reader's unit. */
  reach: { pct: number; length: number }[];
  /** The smallest size within 3 % that carries the load. */
  better: NecSizeSearch | null;
}

interface FindComputed extends Shared {
  mode: 'find';
  target: number;
  search: NecSizeSearch;
}

type Computed = CheckComputed | FindComputed;

function compute(inputs: Inputs): Computed | null {
  if (Object.keys(errorsOf(inputs)).length > 0) return null;
  const amps = ampsOf(inputs);
  if (amps === null) return null;
  const base: Omit<NecDropInput, 'size'> = {
    circuit: inputs.circuit,
    material: inputs.material,
    raceway: inputs.conduit,
    pf: usesPf(inputs) ? fieldNumber(inputs.pf) : 'worst',
    tempC: tempC(inputs),
    volts: fieldNumber(inputs.volts),
    amps,
    lengthFt: lengthFt(inputs),
    sets: inputs.sets,
    solid: inputs.circuit === 'dc' && inputs.solid === 'yes',
  };
  const column = terminalColumn(inputs.terminals, amps);
  if (inputs.mode === 'check') {
    const run = necDrop({ ...base, size: inputs.size, solid: base.solid && listedSolid(inputs.size) });
    if (!run) return null;
    const reach = [NOTE_FEEDER_PCT, NOTE_TOTAL_PCT].map((pct) => ({ pct, length: shownRun(run.input, pct, inputs.lengthUnit) as number }));
    return {
      mode: 'check',
      inputs,
      run,
      reach,
      better: necMinSize(base, NOTE_FEEDER_PCT, column),
      ampacity: necAmpacity(inputs.size, inputs.material, amps, column, inputs.sets),
      neighbours: necNeighbours(run.input),
    };
  }
  const target = fieldNumber(inputs.target);
  const search = necMinSize(base, target, column);
  if (!search) return null;
  const around = search.found ?? search.largest;
  return {
    mode: 'find',
    inputs,
    target,
    search,
    ampacity: necAmpacity(around.input.size, inputs.material, amps, column, inputs.sets),
    neighbours: necNeighbours(around.input),
  };
}

function inputsFromQuery(params: URLSearchParams): Inputs {
  const material = choiceParam(params, 'material', ['Cu', 'Al'] as Material[]) ?? DEFAULTS.material;
  const circuit = choiceParam(params, 'circuit', ['single', 'three', 'dc'] as NecCircuit[]) ?? DEFAULTS.circuit;
  const pf = numberParam(params, 'pf');
  return {
    mode: choiceParam(params, 'mode', ['check', 'find'] as Mode[]) ?? DEFAULTS.mode,
    circuit,
    volts: numberParam(params, 'volts') ?? (circuit === 'dc' ? '12' : DEFAULTS.volts),
    load: numberParam(params, 'load') ?? DEFAULTS.load,
    loadUnit: choiceParam(params, 'loadUnit', ['A', 'W'] as LoadUnit[]) ?? DEFAULTS.loadUnit,
    pfKnown: pf === null ? 'no' : 'yes',
    pf: pf ?? DEFAULTS.pf,
    conduit: choiceParam(params, 'conduit', ['pvc', 'steel', 'al'] as Raceway[]) ?? DEFAULTS.conduit,
    material,
    size: choiceParam(params, 'size', necDropSizes(circuit, material)) ?? DEFAULTS.size,
    solid: choiceParam(params, 'solid', ['no', 'yes'] as YesNo[]) ?? DEFAULTS.solid,
    target: numberParam(params, 'target') ?? DEFAULTS.target,
    sets: choiceParam(params, 'sets', NEC_SETS.map(String)) ? Number(params.get('sets')) : DEFAULTS.sets,
    length: numberParam(params, 'length') ?? DEFAULTS.length,
    lengthUnit: choiceParam(params, 'lengthUnit', ['ft', 'm'] as LengthUnit[]) ?? DEFAULTS.lengthUnit,
    temp: numberParam(params, 'temp') ?? DEFAULTS.temp,
    tempUnit: choiceParam(params, 'tempUnit', ['C', 'F'] as TempUnit[]) ?? DEFAULTS.tempUnit,
    terminals: choiceParam(params, 'terminals', ['unknown', '60', '75'] as Terminals[]) ?? DEFAULTS.terminals,
  };
}

/** A setting under "More settings" that is not at its start value, so the panel opens with a shared link. */
const moreChanged = (i: Inputs) =>
  i.sets !== DEFAULTS.sets || i.temp !== DEFAULTS.temp || i.tempUnit !== DEFAULTS.tempUnit || i.terminals !== DEFAULTS.terminals;

const CIRCUIT_NAME: Record<NecCircuit, string> = { single: 'single-phase', three: 'three-phase', dc: 'DC' };
const CONDUIT_NAME: Record<Raceway, string> = { pvc: 'PVC conduit', al: 'aluminum conduit', steel: 'steel conduit' };
const QUICK =
  'inline-flex h-11 items-center justify-center rounded-[6px] border border-ink bg-white px-2.5 font-mono text-[14px] text-ink hover:bg-ink hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-ink sm:px-3 sm:text-[15px]';

/** The length as entered, with its unit. */
function LengthText({ inputs }: { inputs: Inputs }) {
  return <Val v={fieldNumber(inputs.length)} unit={inputs.lengthUnit} src="input" />;
}

/** The longest run in the reader's unit; one too short for a figure is said in words rather than as 0. */
function Reach({ length, inputs }: { length: number; inputs: Inputs }) {
  if (length > 0) return <Val v={length} unit={inputs.lengthUnit} src={CALC} />;
  return <>{inputs.lengthUnit === 'ft' ? 'less than a foot' : 'less than a tenth of a meter'}</>;
}

/** The temperature as entered, and in °C when the reader entered °F. */
function TempText({ inputs }: { inputs: Inputs }) {
  const v = fieldNumber(inputs.temp);
  if (inputs.tempUnit === 'C') return <Val v={v} unit="°C" src="input" />;
  return (
    <>
      <Val v={v} unit="°F" src="input" /> (<Val v={fahrenheitToCelsius(v)} unit="°C" src={CALC} format={{ upTo: 1 }} />)
    </>
  );
}

/** The current: as entered, or worked out from the watts (three significant figures). */
function AmpsText({ inputs, amps }: { inputs: Inputs; amps: number }) {
  if (inputs.loadUnit === 'A') return <Val v={amps} unit="A" src="input" />;
  return <Val v={amps} unit="A" src={PCALC} format={SIG} />;
}

export function VoltageDropTool() {
  const [inputs, setInputs] = useState<Inputs>(DEFAULTS);
  const [result, setResult] = useState<Computed | null>(null);
  const [sizeNote, setSizeNote] = useState<string | null>(null);
  const [moreOpen, setMoreOpen] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const fieldErrors = useFieldErrors();
  const errors = errorsOf(inputs);
  const query = useMemo(() => {
    if (!result) return '';
    const i = result.inputs;
    return buildQuery({
      mode: i.mode,
      circuit: i.circuit,
      volts: i.volts,
      load: i.load,
      loadUnit: i.loadUnit,
      pf: usesPf(i) ? i.pf : null,
      conduit: isAc(i) ? i.conduit : null,
      material: i.material,
      size: i.mode === 'check' ? i.size : null,
      solid: usesSolid(i) && i.solid === 'yes' ? 'yes' : null,
      target: i.mode === 'find' ? i.target : null,
      sets: i.sets,
      length: i.length,
      lengthUnit: i.lengthUnit,
      temp: i.temp,
      tempUnit: i.tempUnit,
      terminals: i.terminals === 'unknown' ? null : i.terminals,
    });
  }, [result]);
  const { markChanged, shareUrl } = useUrlState(query, (params) => {
    const next = inputsFromQuery(movedDropLink(params));
    setInputs(next);
    setResult(compute(next));
    if (moreChanged(next)) setMoreOpen(true);
  });
  const stale = useLiveAnswer(inputs, DEFAULTS, compute, setResult);

  const update = (patch: Partial<Inputs>) => {
    markChanged();
    setInputs((prev) => ({ ...prev, ...patch }));
  };

  /** Changes that can leave the chosen size out of the table: the size moves to the nearest one listed, and a line says so. */
  const updateAndFit = (patch: Partial<Inputs>) => {
    const next = { ...inputs, ...patch };
    const sizes = necDropSizes(next.circuit, next.material);
    if (sizes.includes(next.size)) {
      setSizeNote(null);
      update(patch);
      return;
    }
    const size = isKcmil(next.size) ? sizes[sizes.length - 1] : sizes[0];
    setSizeNote(
      isKcmil(next.size)
        ? 'Table 9 ends at 1000 kcmil, so the size moved there.'
        : next.material === 'Al'
          ? 'Aluminum starts at 12 AWG in Table 310.16, so the size moved there.'
          : 'Table 9 starts at 14 AWG, so the size moved there.',
    );
    update({ ...patch, size });
  };

  const setCircuit = (circuit: NecCircuit) => {
    const usual = NEC_QUICK_VOLTS[circuit];
    const volts = fieldNumber(inputs.volts);
    // a voltage that is a usual one of the new circuit stays; otherwise the field takes that circuit's own
    const keep = usual.includes(volts) || (circuit !== 'three' && volts <= NEC_VOLTS_MAX[circuit] && inputs.circuit !== 'dc' && circuit !== 'dc');
    updateAndFit({ circuit, volts: keep ? inputs.volts : String(usual[0]) });
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (Object.keys(errors).length > 0) {
      if (errors.temp) setMoreOpen(true);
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
    setSizeNote(null);
    setMoreOpen(false);
    setInputs(DEFAULTS);
    setResult(null);
  };

  const shown = (name: FieldName) => fieldErrors.shown(name, errors[name]);
  const sizes = necDropSizes(inputs.circuit, inputs.material);
  const awgSizes = sizes.filter((s) => !isKcmil(s));
  const kcmilSizes = sizes.filter((s) => isKcmil(s));
  const three = inputs.circuit === 'three';

  return (
    <div>
      <form ref={formRef} onSubmit={onSubmit} noValidate aria-label="Voltage drop calculator">
        <Segmented
          name="mode"
          legend="Calculate"
          value={inputs.mode}
          options={[
            { value: 'check', label: 'Drop for a size' },
            { value: 'find', label: 'Size for a target' },
          ]}
          onChange={(mode) => update({ mode })}
        />

        <div className="mt-6 grid gap-x-10 gap-y-6 lg:grid-cols-2">
          <div className="space-y-6">
            <Segmented
              name="circuit"
              legend="Circuit"
              value={inputs.circuit}
              options={[
                { value: 'single', label: 'Single-phase' },
                { value: 'three', label: 'Three-phase' },
                { value: 'dc', label: 'DC' },
              ]}
              onChange={setCircuit}
            />

            <Field
              id="volts"
              label={three ? 'Supply voltage, line to line' : 'Supply voltage'}
              hint={
                inputs.circuit === 'dc' ? (
                  'The voltage at the battery or power supply.'
                ) : three ? (
                  'The nominal system voltages, or the voltage you measured.'
                ) : (
                  <span data-src={VOLTS}>
                    The voltage across the load: <Val v={240} unit="V" src={VOLTS} /> for a load across both legs of a 120/240 V service.
                  </span>
                )
              }
              error={shown('volts')}
            >
              <div className="flex flex-wrap gap-2">
                <TextInput
                  id="volts"
                  value={inputs.volts}
                  onChange={(volts) => update({ volts })}
                  onBlur={() => fieldErrors.touch('volts')}
                  error={shown('volts')}
                  describedById={describedBy('volts', shown('volts'), true)}
                  className="max-w-[6rem]"
                />
                {NEC_QUICK_VOLTS[inputs.circuit].map((v) => (
                  <button key={v} type="button" onClick={() => update({ volts: String(v) })} className={QUICK} aria-label={`Set ${v} V`}>
                    <Num v={v} src={inputs.circuit === 'dc' ? CALC : VOLTS} />
                  </button>
                ))}
              </div>
            </Field>

            <div>
              <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2 sm:justify-start">
                <label htmlFor="load" className={FIELD_LABEL}>
                  {inputs.loadUnit === 'A' ? 'Load current' : 'Load power'}
                </label>
              </div>
              <div className="mt-2 flex gap-2">
                <TextInput
                  id="load"
                  value={inputs.load}
                  onChange={(load) => update({ load })}
                  onBlur={() => fieldErrors.touch('load')}
                  error={shown('load')}
                  describedById={describedBy('load', shown('load'), true)}
                  className="min-w-0 max-w-[11rem]"
                />
                {/* on a 320 px screen the field gives way, so the two units keep one row */}
                <div className="shrink-0">
                  <Segmented
                    name="load-unit"
                    legend="Enter the load in"
                    srLegend
                    value={inputs.loadUnit}
                    options={[
                      { value: 'A', label: 'Amps' },
                      { value: 'W', label: 'Watts' },
                    ]}
                    onChange={(loadUnit) => update({ loadUnit })}
                  />
                </div>
              </div>
              {shown('load') ? (
                <p id="load-error" className="mt-1.5 text-[14px] font-semibold leading-snug text-ink">
                  {shown('load')}
                </p>
              ) : (
                <p id="load-hint" className={FIELD_HINT}>
                  {inputs.loadUnit === 'A'
                    ? three
                      ? 'The current in each line, from the nameplate or a measurement.'
                      : 'What the load draws, from its nameplate, not the breaker size.'
                    : three
                      ? 'Real power in watts, all three phases together.'
                      : 'Real power in watts.'}
                </p>
              )}
            </div>

            {isAc(inputs) && (
              <div>
                {inputs.loadUnit === 'A' && (
                  <Segmented
                    name="pf-known"
                    legend="Power factor"
                    value={inputs.pfKnown}
                    options={[
                      { value: 'no', label: 'Not sure' },
                      { value: 'yes', label: 'I know it' },
                    ]}
                    onChange={(pfKnown) => update({ pfKnown })}
                  />
                )}
                {usesPf(inputs) ? (
                  <Field
                    id="pf"
                    label={inputs.loadUnit === 'A' ? <span className="sr-only">Power factor</span> : 'Power factor'}
                    hint={
                      <>
                        <Num v={1} src="input" /> for a heater or another resistive load; for a motor, the figure on its nameplate or data sheet.
                      </>
                    }
                    error={shown('pf')}
                  >
                    <TextInput
                      id="pf"
                      value={inputs.pf}
                      onChange={(pf) => update({ pf })}
                      onBlur={() => fieldErrors.touch('pf')}
                      error={shown('pf')}
                      describedById={describedBy('pf', shown('pf'), true)}
                      className="max-w-[7rem]"
                    />
                  </Field>
                ) : (
                  <p className={FIELD_HINT}>Not sure gives the largest drop any power factor can cause.</p>
                )}
              </div>
            )}
          </div>

          <div className="space-y-6">
            <Segmented
              name="material"
              legend="Conductor"
              value={inputs.material}
              options={[
                { value: 'Cu', label: 'Copper' },
                { value: 'Al', label: 'Aluminum' },
              ]}
              onChange={(material) => updateAndFit({ material })}
            />

            {inputs.mode === 'check' ? (
              <Field
                id="size"
                label="Wire size"
                hint={
                  sizeNote ?? (
                    <span data-src={TABLES}>
                      {inputs.material === 'Cu' ? 'Copper' : 'Aluminum'} from <span data-size={sizes[0]}>{formatSize(sizes[0])}</span> to{' '}
                      <span data-size={sizes[sizes.length - 1]}>{formatSize(sizes[sizes.length - 1])}</span>, the sizes in NEC Chapter 9 Table{' '}
                      <Num v={inputs.circuit === 'dc' ? 8 : 9} src={TABLES} />.
                    </span>
                  )
                }
              >
                <SelectInput
                  id="size"
                  value={inputs.size}
                  onChange={(size) => {
                    setSizeNote(null);
                    update({ size });
                  }}
                  describedById="size-hint"
                >
                  <optgroup label="AWG">
                    {awgSizes.map((s) => (
                      <option key={s} value={s} data-size={s}>
                        {formatSize(s)}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="kcmil">
                    {kcmilSizes.map((s) => (
                      <option key={s} value={s} data-size={s}>
                        {formatSize(s)}
                      </option>
                    ))}
                  </optgroup>
                </SelectInput>
              </Field>
            ) : (
              <Field
                id="target"
                label="Your target, largest drop"
                hint={
                  <span data-src={NOTE}>
                    In percent of the supply. <Val v={NOTE_FEEDER_PCT} unit="%" src={NOTE} /> is the figure in the NEC&apos;s informational notes,
                    advice for efficiency rather than a limit.
                  </span>
                }
                error={shown('target')}
              >
                <TextInput
                  id="target"
                  value={inputs.target}
                  onChange={(target) => update({ target })}
                  onBlur={() => fieldErrors.touch('target')}
                  error={shown('target')}
                  describedById={describedBy('target', shown('target'), true)}
                  className="max-w-[7rem]"
                />
              </Field>
            )}

            {usesSolid(inputs) && (
              <Segmented
                name="solid"
                legend="Wire construction"
                value={inputs.solid}
                options={[
                  { value: 'no', label: 'Stranded' },
                  { value: 'yes', label: 'Solid' },
                ]}
                onChange={(solid) => update({ solid })}
              />
            )}

            <Field id="length" label="Length, one way" hint="From the supply to the load, as the wire runs." error={shown('length')}>
              <div className="flex gap-2">
                <TextInput
                  id="length"
                  value={inputs.length}
                  onChange={(length) => update({ length })}
                  onBlur={() => fieldErrors.touch('length')}
                  error={shown('length')}
                  describedById={describedBy('length', shown('length'), true)}
                  className="max-w-[11rem]"
                />
                <Segmented
                  name="length-unit"
                  legend="Length unit"
                  srLegend
                  value={inputs.lengthUnit}
                  options={[
                    { value: 'ft', label: 'ft' },
                    { value: 'm', label: 'm' },
                  ]}
                  onChange={(lengthUnit) => update({ lengthUnit })}
                />
              </div>
            </Field>

            {isAc(inputs) && (
              <div>
                <Segmented
                  name="conduit"
                  legend="Conduit"
                  value={inputs.conduit}
                  options={[
                    { value: 'pvc', label: 'PVC' },
                    { value: 'steel', label: 'Steel' },
                    { value: 'al', label: 'Aluminum' },
                  ]}
                  onChange={(conduit) => update({ conduit })}
                />
                <p className={FIELD_HINT}>For cable without a metal conduit, choose PVC. Steel raises the drop on large wire.</p>
              </div>
            )}
          </div>
        </div>

        <details
          className="mt-6 border-t border-cut-rule pt-4"
          open={moreOpen}
          onToggle={(e) => setMoreOpen(e.currentTarget.open)}
        >
          <summary className="cursor-pointer font-display text-[15px] font-semibold text-ink underline decoration-cut-line decoration-2 underline-offset-[3px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-ink">
            More settings: parallel sets, temperature, terminals
          </summary>
          <div className="mt-5 grid gap-x-10 gap-y-6 lg:grid-cols-2">
            <div>
              <Segmented
                name="sets"
                legend="Sets in parallel"
                value={String(inputs.sets)}
                options={NEC_SETS.map((n) => ({ value: String(n), label: <Num v={n} src={CALC} /> }))}
                onChange={(sets) => update({ sets: Number(sets) })}
              />
              <p className={FIELD_HINT}>
                Conductors of this size run together for each leg of the circuit; <Num v={1} src={CALC} /> for an ordinary run.
              </p>
            </div>
            <Field
              id="temp"
              label="Conductor temperature"
              hint={
                <span data-src={TABLES}>
                  Tables 8 and 9 are for <Val v={TABLE_8_TEMP_C} unit="°C" src={TABLES} />. A lightly loaded wire runs cooler and drops less.
                </span>
              }
              error={shown('temp')}
            >
              <div className="flex flex-wrap gap-2">
                <TextInput
                  id="temp"
                  value={inputs.temp}
                  onChange={(temp) => update({ temp })}
                  onBlur={() => fieldErrors.touch('temp')}
                  error={shown('temp')}
                  describedById={describedBy('temp', shown('temp'), true)}
                  className="max-w-[6rem]"
                />
                <Segmented
                  name="temp-unit"
                  legend="Temperature unit"
                  srLegend
                  value={inputs.tempUnit}
                  options={[
                    { value: 'C', label: '°C' },
                    { value: 'F', label: '°F' },
                  ]}
                  onChange={(tempUnit) => update({ tempUnit })}
                />
              </div>
            </Field>
            <div className="lg:col-span-2">
              <Segmented
                name="terminals"
                legend="Terminal rating, for the ampacity check"
                value={inputs.terminals}
                options={[
                  { value: 'unknown', label: 'Not sure' },
                  { value: '60', label: <Val v={TERMINATION_RULES.columnAtOrBelowLimit} unit="°C" src={TERM} /> },
                  { value: '75', label: <Val v={TERMINATION_RULES.columnAboveLimit} unit="°C" src={TERM} /> },
                ]}
                onChange={(terminals) => update({ terminals })}
              />
              <p className={FIELD_HINT} data-src={TERM}>
                Not sure: the <Val v={TERMINATION_RULES.columnAtOrBelowLimit} unit="°C" src={TERM} /> column of Table 310.16 up to{' '}
                <Val v={TERMINATION_RULES.limitA} unit="A" src={TERM} /> and the <Val v={TERMINATION_RULES.columnAboveLimit} unit="°C" src={TERM} />{' '}
                column above, as in NEC 110.14(C).
              </p>
            </div>
          </div>
        </details>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button type="submit" className={BUTTON_PRIMARY}>
            Calculate
          </button>
          <button type="button" onClick={onReset} className={BUTTON_SECONDARY}>
            Reset
          </button>
        </div>
      </form>

      {result && stale && <StaleNote />}
      {result?.mode === 'check' && <CheckResult result={result} headingRef={headingRef} shareUrl={shareUrl} />}
      {result?.mode === 'find' && <FindResult result={result} headingRef={headingRef} shareUrl={shareUrl} />}
    </div>
  );
}

// ── Results ─────────────────────────────────────────────────────────────────────────────────────────────────────────

const PROSE = 'mt-6 max-w-[38rem] space-y-4 text-[17px] leading-[1.65] text-ink';

/** The answer and its two companions on one line: no boxes, hairlines between them (stacked in two rows on a phone). */
function Answer({ main, mainLabel, items }: { main: ReactNode; mainLabel: string; items: { key: string; value: ReactNode; label: ReactNode }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-x-5 gap-y-4 sm:flex sm:items-end sm:gap-x-0">
      <div className="col-span-2 flex flex-col-reverse sm:pr-6">
        <dt className="mt-2 text-[14px] leading-snug text-[#555555]">{mainLabel}</dt>
        <dd className="font-figures text-[42px] font-semibold leading-none tracking-[-0.05em] text-ink sm:text-[56px]">{main}</dd>
      </div>
      {items.map((item) => (
        <div key={item.key} className="flex flex-col-reverse border-l border-cut-rule-dark pl-4 sm:px-5">
          <dt className="mt-2 text-[14px] leading-snug text-[#555555]">{item.label}</dt>
          <dd className="font-figures text-[22px] leading-none tracking-[-0.04em] text-ink sm:text-[26px]">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** The circuit in words: "120 V single-phase", "480 V three-phase", "12 V DC". */
function CircuitText({ inputs }: { inputs: Inputs }) {
  return (
    <>
      <Val v={fieldNumber(inputs.volts)} unit="V" src="input" /> {CIRCUIT_NAME[inputs.circuit]}
    </>
  );
}

function SizeText({ size }: { size: SizeKey }) {
  return (
    <span data-size={size} className="whitespace-nowrap">
      {formatSize(size)}
    </span>
  );
}

const metalName = (material: Material) => (material === 'Cu' ? 'copper' : 'aluminum');

/** "12 AWG copper" or "2 × 1/0 AWG aluminum". */
function RunName({ run }: { run: NecDrop }) {
  return (
    <>
      {run.sets > 1 && (
        <>
          <Num v={run.sets} src="input" /> ×{' '}
        </>
      )}
      <SizeText size={run.input.size} /> {run.input.solid ? 'solid ' : ''}
      {metalName(run.input.material)}
    </>
  );
}

/** The load voltage keeps the decimals of the drop (120 V − 8.00 V = 112.00 V). */
function LoadVolts({ run }: { run: NecDrop }) {
  return <Val v={run.loadVolts} unit="V" src={CALC} format={{ fixed: decimalsAtSig(run.vdVolts, NEC_SIG) }} />;
}

/** The values table: current, resistance, reactance, impedance, drop, percent, load voltage, heat and ampacity. */
function ValuesTable({ run, inputs, ampacity }: { run: NecDrop; inputs: Inputs; ampacity: NecAmpacity }) {
  const ac = inputs.circuit !== 'dc';
  const at75 = tempC(inputs) === TABLE_8_TEMP_C;
  const rows: { key: string; label: ReactNode; value: ReactNode }[] = [
    {
      key: 'amps',
      label: inputs.loadUnit === 'W' ? 'Current, from the power' : 'Current',
      value: <AmpsText inputs={inputs} amps={run.input.amps} />,
    },
    {
      key: 'r',
      label: (
        <span data-src={TABLES}>
          {ac ? 'Resistance' : 'DC resistance'} of one wire per 1,000 ft, Table <Num v={run.rTable} src={TABLES} />
          {at75 ? '' : ', at your temperature'}
        </span>
      ),
      value: <Val v={run.r} unit="Ω" src={CALC} format={{ sig: at75 ? tableSig(run.rTable) : NEC_SIG }} />,
    },
    ...(ac
      ? [
          {
            key: 'x',
            label: (
              <span data-src={TABLES}>
                Reactance per 1,000 ft in {CONDUIT_NAME[inputs.conduit]}, Table <Num v={9} src={TABLES} />
              </span>
            ),
            value: <Val v={run.x} unit="Ω" src={TABLES} format={{ sig: 2 }} />,
          },
          {
            key: 'z',
            label: usesPf(inputs) ? (
              <span data-src={CALC}>
                Impedance per 1,000 ft at power factor <Num v={fieldNumber(inputs.pf)} src="input" />
              </span>
            ) : (
              <span data-src={CALC}>Impedance per 1,000 ft, the largest of any power factor</span>
            ),
            value: <Val v={run.z} unit="Ω" src={CALC} format={SIG} />,
          },
        ]
      : []),
    { key: 'vd', label: 'Voltage drop', value: <Val v={run.vdVolts} unit="V" src={CALC} format={SIG} /> },
    { key: 'pct', label: 'Drop, percent of the supply', value: <Val v={run.vdPct} unit="%" src={CALC} format={SIG} /> },
    { key: 'load', label: 'Voltage at the load', value: <LoadVolts run={run} /> },
    { key: 'loss', label: 'Heat in the wire', value: <Val v={run.lossW} unit="W" src={CALC} format={SIG} /> },
    ...(ampacity.allowedA !== null
      ? [
          {
            key: 'amp',
            label: (
              <>
                {run.sets > 1 ? 'Ampacity of the sets together' : 'Ampacity'}, <Val v={ampacity.column} unit="°C" src={AMP} /> column
              </>
            ),
            value: <Val v={ampacity.ratedA ?? ampacity.allowedA} unit="A" src={ampacity.ratedA === null ? SMALL : AMP} />,
          },
        ]
      : []),
  ];
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-[15px]" data-src={CALC}>
        <caption className="sr-only">The run&apos;s values</caption>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key} className="border-b border-cut-rule first:border-t-2 first:border-t-ink">
              <th scope="row" className="py-2 pr-4 text-left font-normal">
                {r.label}
              </th>
              <td className="whitespace-nowrap py-2 pl-4 text-right font-figures">{r.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The arithmetic of the drop in words and figures. */
function HowWorkedOut({ run, inputs }: { run: NecDrop; inputs: Inputs }) {
  const { circuit, amps, lengthFt: ft } = run.input;
  const k = necFactor(circuit);
  // the factors as shown; when their product rounds to a different figure, the sentence says ≈ rather than =
  const shownI = inputs.loadUnit === 'W' ? asShown(amps) : amps;
  const shownL = Number(ft.toFixed(1));
  const product = (k * shownI * asShown(run.z) * shownL) / (1000 * run.sets);
  const same = asShown(product) === asShown(run.vdVolts);
  return (
    <>
      <p data-src={CALC}>
        <strong>How it is worked out:</strong> {circuit === 'three' ? '√3' : <Num v={k} src={CALC} />} × <AmpsText inputs={inputs} amps={amps} /> ×{' '}
        <Val v={run.z} unit="Ω" src={CALC} format={SIG} /> × <Val v={ft} unit="ft" src={CALC} format={{ upTo: 1 }} /> ÷ 1,000{' '}
        {run.sets > 1 && (
          <>
            ÷ <Num v={run.sets} src="input" /> sets{' '}
          </>
        )}
        {same ? '=' : '≈'} <Val v={run.vdVolts} unit="V" src={CALC} format={SIG} />
        {same ? '' : ' (the factors are rounded here; the result is not)'}.{' '}
        {circuit === 'three'
          ? 'On a balanced three-phase circuit the drop between two lines is √3 times the drop along one wire.'
          : 'The current runs out on one wire and back on the other, so both lengths count.'}
      </p>
      {circuit !== 'dc' && (
        <p data-src={CALC}>
          <strong>The impedance</strong> joins the wire&apos;s resistance R and its reactance X.{' '}
          {usesPf(inputs) ? (
            <>
              At your power factor it is R × <Num v={fieldNumber(inputs.pf)} src="input" /> + X ×{' '}
              <Num v={Math.sin(Math.acos(fieldNumber(inputs.pf)))} src={CALC} format={{ upTo: 3 }} />, the formula in the notes to Table{' '}
              <Num v={9} src={TABLES} />.
            </>
          ) : (
            <>
              With the power factor unknown it is √(R² + X²), the most the wire can drop
              {run.pfAtMax !== null && (
                <>
                  ; for this wire that happens at a power factor of <Num v={run.pfAtMax} src={CALC} format={{ upTo: 2 }} />
                </>
              )}
              .
            </>
          )}
        </p>
      )}
    </>
  );
}

/** The informational notes' comparison, for an AC drop. */
function NoteLine({ run }: { run: NecDrop }) {
  const shown = asShown(run.vdPct);
  return (
    <p data-src={NOTE}>
      <strong>For comparison:</strong> informational notes in the 2023 NEC (210.19 for branch circuits, 215.2(A) for feeders) say that wire
      sized for no more than <Val v={NOTE_FEEDER_PCT} unit="%" src={NOTE} /> drop at the farthest outlet, and no more than{' '}
      <Val v={NOTE_TOTAL_PCT} unit="%" src={NOTE} /> on feeder and branch circuit together, gives reasonable efficiency. They are advice, not a
      limit. This run is {shown > NOTE_FEEDER_PCT ? 'above' : 'within'} <Val v={NOTE_FEEDER_PCT} unit="%" src={NOTE} />.
    </p>
  );
}

function HeatLine({ run }: { run: NecDrop }) {
  return (
    <p>
      <strong>Heat:</strong> at this current the wire turns <Val v={run.lossW} unit="W" src={CALC} format={SIG} /> into heat, energy paid for
      while the load runs.
    </p>
  );
}

/** The load against the ampacity: whether the wire carries it, and which figure says no. */
function AmpacityLine({ run, ampacity }: { run: NecDrop; ampacity: NecAmpacity }) {
  const { size, material, amps } = run.input;
  if (ampacity.allowedA === null) return null;
  const wire = (
    <>
      <SizeText size={size} /> {metalName(material)}
    </>
  );
  return (
    <p>
      <strong>{ampacity.ok ? 'Ampacity:' : 'Too small for the load:'}</strong>{' '}
      {ampacity.ratedA !== null ? (
        <>
          NEC Table 310.16 lets {run.sets > 1 && <><Num v={run.sets} src="input" /> sets of </>}
          {wire} carry <Val v={ampacity.ratedA} unit="A" src={AMP} /> in its <Val v={ampacity.column} unit="°C" src={AMP} /> column
          {ampacity.limitA !== null && ampacity.limitA < ampacity.ratedA && (
            <>
              , and 240.4(D) holds its breaker to <Val v={ampacity.limitA} unit="A" src={SMALL} />
            </>
          )}
          {ampacity.ok ? (
            <>
              , enough for the <Val v={amps} unit="A" src={CALC} format={{ upTo: 1 }} /> load before any correction for heat or bundled wires.
            </>
          ) : (
            <>
              , less than the <Val v={amps} unit="A" src={CALC} format={{ upTo: 1 }} /> this load draws. Pick a larger size whatever the drop.
            </>
          )}
        </>
      ) : (
        <>
          240.4(D) holds the breaker or fuse of {wire} to <Val v={ampacity.limitA as number} unit="A" src={SMALL} />, and only on its conditions
          {ampacity.ok ? '.' : ', less than this load draws. Pick a larger size whatever the drop.'}
        </>
      )}{' '}
      The{' '}
      <Link href="/calculators/wire-size-calculator" className={LINK}>
        wire size calculator
      </Link>{' '}
      sizes the wire for its breaker, corrections included.
    </p>
  );
}

/** What the sets in parallel add up to, and the size they start at. */
function ParallelLine({ run }: { run: NecDrop }) {
  if (run.sets === 1) return null;
  const { size } = run.input;
  const eq = parallelEquivalent(size, run.sets);
  return (
    <p>
      <strong>In parallel</strong>, <Num v={run.sets} src="input" /> conductors of <SizeText size={size} /> have{' '}
      <Val v={eq.totalCmil} unit="cmil" src={CALC} /> together, and the drop is divided by <Num v={run.sets} src="input" />.
      {eq.smallestSingleSize ? (
        <>
          {' '}
          The smallest single size with at least that area is <SizeText size={eq.smallestSingleSize} />.
        </>
      ) : null}
      {belowParallelMin(size, run.sets) && (
        <>
          {' '}
          The 2017 NEC (310.10(H)(1)) lets conductors run in parallel from <SizeText size={NEC_PARALLEL_MIN} /> up, with exceptions such as
          control wiring, so this size does not qualify for an ordinary circuit.
        </>
      )}
    </p>
  );
}

/** What the result rests on, and where to go next; part of the explanations' two columns. */
function Assumptions({ inputs }: { inputs: Inputs }) {
  const ac = inputs.circuit !== 'dc';
  return (
    <>
      <p data-src={TABLES}>
        <strong>Assumed:</strong> {ac ? 'three single conductors in conduit' : 'uncoated conductors'} at <TempText inputs={inputs} />, with the{' '}
        {ac ? 'resistance and reactance of NEC Chapter 9 Table 9' : 'resistance of NEC Chapter 9 Table 8'}
        {inputs.circuit === 'three' ? ', and the same current in all three lines' : ''}. Splices and terminals add a little more.{' '}
        <Link href="/methodology#ac-dc-impedance" className={LINK}>
          How these values are calculated
        </Link>
        .
      </p>
      <p>
        <strong>Next:</strong> the{' '}
        <Link href="/guides/voltage-drop-chart" className={LINK}>
          voltage drop chart
        </Link>{' '}
        shows every size and current at once, and{' '}
        <Link href="/guides/nec-voltage-drop" className={LINK}>
          what the NEC says about voltage drop
        </Link>{' '}
        covers the notes and the few real limits.
      </p>
    </>
  );
}

function Bars({ neighbours, chosen, material, target }: { neighbours: NecDrop[]; chosen: SizeKey; material: Material; target?: number }) {
  return (
    <div className="mt-4 max-w-[40rem]">
      <RunBars
        rows={neighbours.map((n) => ({ size: n.input.size, value: n.vdPct, format: SIG }))}
        chosen={chosen}
        material={material}
        src={CALC}
        unit="%"
        label={target === undefined ? 'Voltage drop in percent in nearby sizes' : `Voltage drop in percent in nearby sizes; your target is ${target} %`}
        target={target}
        face="font-figures"
      />
    </div>
  );
}

/** What to do about the drop, in one sentence. */
function Verdict({ within, carries, best, same }: { within: boolean; carries: boolean; best: SizeKey | null; same: boolean }) {
  if (best === null) return <>No single size keeps this run within <Val v={NOTE_FEEDER_PCT} unit="%" src={NOTE} />: use parallel sets.</>;
  const three = <Val v={NOTE_FEEDER_PCT} unit="%" src={NOTE} />;
  const use = (
    <strong>
      <SizeText size={best} />
    </strong>
  );
  if (same) return <>It is the smallest size that stays within {three} and carries the load.</>;
  if (!within) return <>To stay within {three}, use {use} or larger.</>;
  if (!carries) return <>It is within {three} but too small for the current: use {use} or larger.</>;
  return <>It is within {three}, and so is {use}, the smallest size that carries the load.</>;
}

const RESULT = 'mt-9 border-t-2 border-ink pt-6';
const RESULT_LABEL = 'max-w-[46rem] font-display text-[15px] font-semibold leading-snug text-ink focus:outline-none';
const RESULT_GRID = 'mt-4 grid items-start gap-x-14 gap-y-8 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)]';
/** The explanations under the panels: how the drop is worked out on the left, the wire and what is assumed on the right
    with the buttons (RESULT_STEPS), so no half of a wide screen stands empty. */
const WHY = 'mt-8 border-t border-cut-rule pt-6 text-[16.5px] leading-[1.6] text-ink';
const WHY_COLUMN = 'space-y-4';

function CheckResult({
  result,
  headingRef,
  shareUrl,
}: {
  result: CheckComputed;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  shareUrl: () => string;
}) {
  const { inputs, run, neighbours, ampacity, reach, better } = result;
  const best = better?.found ?? null;
  const within = asShown(run.vdPct) <= NOTE_FEEDER_PCT;
  const same = best !== null && best.input.size === run.input.size;
  return (
    <section aria-labelledby="result-heading" className={RESULT}>
      <h2 id="result-heading" ref={headingRef} tabIndex={-1} className={RESULT_LABEL}>
        <RunName run={run} />, <LengthText inputs={inputs} /> one way, <AmpsText inputs={inputs} amps={run.input.amps} /> on{' '}
        <CircuitText inputs={inputs} />
        {isAc(inputs) ? `, in ${CONDUIT_NAME[inputs.conduit]}` : ''}
      </h2>
      {run.overSupply ? (
        <p className="mt-3 max-w-[38rem] text-[17px] leading-[1.6] text-ink">
          The calculated drop is larger than the supply voltage, so this wire cannot deliver that current. Choose a larger size, a shorter run or
          a higher voltage.
        </p>
      ) : (
        <>
          <div className={RESULT_GRID}>
            <div>
              <Answer
                main={<Val v={run.vdPct} unit="%" src={CALC} format={SIG} />}
                mainLabel="voltage drop"
                items={[
                  { key: 'load', value: <LoadVolts run={run} />, label: 'left at the load' },
                  ...(best && !same
                    ? [
                        {
                          key: 'size',
                          value: <SizeText size={best.input.size} />,
                          label: (
                            <>
                              smallest size for <Val v={NOTE_FEEDER_PCT} unit="%" src={NOTE} />
                            </>
                          ),
                        },
                      ]
                    : [
                        {
                          key: 'reach',
                          value: <Reach length={reach[0].length} inputs={inputs} />,
                          label: (
                            <>
                              longest run for <Val v={NOTE_FEEDER_PCT} unit="%" src={NOTE} />
                            </>
                          ),
                        },
                      ]),
                ]}
              />
              <p className="mt-5 text-[17px] leading-[1.6] text-ink">
                The wire uses up{' '}
                <strong>
                  <Val v={run.vdVolts} unit="V" src={CALC} format={SIG} />
                </strong>{' '}
                of the <Val v={run.input.volts} unit="V" src="input" /> supply. This size reaches <Val v={reach[0].pct} unit="%" src={NOTE} /> at{' '}
                <Reach length={reach[0].length} inputs={inputs} /> and <Val v={reach[1].pct} unit="%" src={NOTE} /> at{' '}
                <Reach length={reach[1].length} inputs={inputs} /> one way.{' '}
                <Verdict within={within} carries={ampacity.ok} best={best?.input.size ?? null} same={same} />
              </p>
              <figure className="mt-6">
                <RunProfile run={run} length={fieldNumber(inputs.length)} lengthUnit={inputs.lengthUnit} />
                <figcaption className="mt-2 text-[14px] leading-snug text-cut-caption">
                  The voltage along the wire, from the supply to the load. It falls evenly, so half the run loses half the volts.
                </figcaption>
              </figure>
            </div>
            <div>
              <ValuesTable run={run} inputs={inputs} ampacity={ampacity} />
              <p className="mt-7 font-display text-[15px] font-semibold text-ink">The same run in the sizes around yours</p>
              <Bars neighbours={neighbours} chosen={run.input.size} material={run.input.material} />
            </div>
          </div>
          <div className={WHY}>
            <div className={RESULT_STEPS}>
              <div className={WHY_COLUMN}>
                <HowWorkedOut run={run} inputs={inputs} />
                {isAc(inputs) && <NoteLine run={run} />}
                <HeatLine run={run} />
              </div>
              <div className={clsx(WHY_COLUMN, 'max-lg:mt-4')}>
                <AmpacityLine run={run} ampacity={ampacity} />
                <ParallelLine run={run} />
                <Assumptions inputs={inputs} />
                <ResultActions shareUrl={shareUrl} />
              </div>
            </div>
          </div>
        </>
      )}
      {run.overSupply && <ResultActions shareUrl={shareUrl} />}
    </section>
  );
}

function FindResult({
  result,
  headingRef,
  shareUrl,
}: {
  result: FindComputed;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  shareUrl: () => string;
}) {
  const { inputs, target, search, neighbours, ampacity } = result;
  const run = search.found;
  const metal = metalName(inputs.material);
  const amps = search.largest.input.amps;
  const smaller = search.smaller;
  const dropsTooMuch = smaller !== null && asShown(smaller.drop.vdPct) > target;
  return (
    <section aria-labelledby="result-heading" className={RESULT}>
      <h2 id="result-heading" ref={headingRef} tabIndex={-1} className={RESULT_LABEL}>
        Smallest {metal} size for a drop of at most <Val v={target} unit="%" src="input" />: <AmpsText inputs={inputs} amps={amps} /> on{' '}
        <CircuitText inputs={inputs} />, <LengthText inputs={inputs} /> one way
        {isAc(inputs) ? `, in ${CONDUIT_NAME[inputs.conduit]}` : ''}
        {inputs.sets > 1 && (
          <>
            , <Num v={inputs.sets} src="input" /> sets in parallel
          </>
        )}
      </h2>
      {run ? (
        <>
          <div className={RESULT_GRID}>
            <div>
              <Answer
                main={<SizeText size={run.input.size} />}
                mainLabel={`the size to use, ${metal}`}
                items={[
                  { key: 'pct', value: <Val v={run.vdPct} unit="%" src={CALC} format={SIG} />, label: 'voltage drop' },
                  { key: 'load', value: <LoadVolts run={run} />, label: 'left at the load' },
                ]}
              />
              <p className="mt-5 text-[17px] leading-[1.6] text-ink">
                {smaller ? (
                  dropsTooMuch ? (
                    <>
                      <strong>The drop decides here.</strong> The next size down, <SizeText size={smaller.drop.input.size} />, would drop{' '}
                      <Val v={smaller.drop.vdPct} unit="%" src={CALC} format={SIG} />, above your target.
                    </>
                  ) : (
                    <>
                      <strong>The current decides here.</strong> <SizeText size={smaller.drop.input.size} /> would drop only{' '}
                      <Val v={smaller.drop.vdPct} unit="%" src={CALC} format={SIG} />, within your target, but its ampacity is below the{' '}
                      <AmpsText inputs={inputs} amps={amps} /> load.
                    </>
                  )
                ) : inputs.sets > 1 ? (
                  <>
                    Parallel sets start at <SizeText size={NEC_PARALLEL_MIN} />, and that is already enough.
                  </>
                ) : (
                  'It is the smallest size of the table, and it is already enough.'
                )}
              </p>
              <figure className="mt-6">
                <RunProfile run={run} length={fieldNumber(inputs.length)} lengthUnit={inputs.lengthUnit} target={target} />
                <figcaption className="mt-2 text-[14px] leading-snug text-cut-caption">
                  The voltage along the wire in <SizeText size={run.input.size} />, from the supply to the load. The dashed line is your target.
                </figcaption>
              </figure>
            </div>
            <div>
              <ValuesTable run={run} inputs={inputs} ampacity={ampacity} />
              <p className="mt-7 font-display text-[15px] font-semibold text-ink">
                The sizes around it; the line marks your target, <Val v={target} unit="%" src="input" />
              </p>
              <Bars neighbours={neighbours} chosen={run.input.size} material={inputs.material} target={target} />
            </div>
          </div>
          <div className={WHY}>
            <div className={RESULT_STEPS}>
              <div className={WHY_COLUMN}>
                <HowWorkedOut run={run} inputs={inputs} />
                <HeatLine run={run} />
              </div>
              <div className={clsx(WHY_COLUMN, 'max-lg:mt-4')}>
                <AmpacityLine run={run} ampacity={ampacity} />
                <ParallelLine run={run} />
                <Assumptions inputs={inputs} />
                <ResultActions shareUrl={shareUrl} />
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className={RESULT_STEPS}>
          <div>
            <div className={PROSE}>
              <p>
                <strong>
                  No size up to <SizeText size={search.largest.input.size} /> does the job.
                </strong>{' '}
                {search.largest.overSupply ? (
                  <>
                    Even <SizeText size={search.largest.input.size} /> would drop more than the supply voltage.
                  </>
                ) : asShown(search.largest.vdPct) > target ? (
                  <>
                    <SizeText size={search.largest.input.size} /> drops <Val v={search.largest.vdPct} unit="%" src={CALC} format={SIG} />.
                  </>
                ) : (
                  <>
                    <SizeText size={search.largest.input.size} /> is within your target but does not carry the load.
                  </>
                )}{' '}
                Run conductors in parallel, shorten the run or use a higher voltage.
              </p>
              <p>The largest sizes; the line marks your target:</p>
            </div>
            <Bars neighbours={neighbours} chosen="" material={inputs.material} target={target} />
          </div>
          <div className={clsx(PROSE, 'text-[16.5px]')}>
            <Assumptions inputs={inputs} />
            <ResultActions shareUrl={shareUrl} />
          </div>
        </div>
      )}
    </section>
  );
}
