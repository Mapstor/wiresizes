'use client';

// The voltage drop formula with the reader's numbers in it (WSZ-052, /guides/voltage-drop-formula): the terms stand in a row
// at the size of a headline, each with its value and its meaning under it, and follow the fields above. R or Z takes the
// color of the wire's metal (the Material Color Rule). Below 768 px the formula keeps one line and its terms become a list.
// Every number comes from src/lib/calculations/nec-voltage-drop.ts.
import { Fragment, useState } from 'react';
import type { ReactNode } from 'react';
import { clsx } from 'clsx';
import Link from '@/components/look/SiteLink';
import { Num } from '@/components/content/Num';
import { Val } from '@/components/content/Val';
import { Field, SelectInput, Segmented, TextInput, describedBy } from '@/components/look/Form';
import { RUN_ALUMINUM, RUN_COPPER } from '@/components/look/RunBars';
import { buildQuery, fieldNumber } from '@/lib/calculations/fields';
import {
  ENGINE_ID,
  NEC_AMPS_MAX,
  NEC_LENGTH_MAX_FT,
  NEC_LENGTH_MIN_FT,
  NEC_QUICK_VOLTS,
  NEC_SIG,
  asShown,
  necAmpacity,
  necDrop,
  necDropSizes,
  necFactor,
  necMinSize,
  tableSig,
} from '@/lib/calculations/nec-voltage-drop';
import type { NecCircuit, NecDropInput, NecPf } from '@/lib/calculations/nec-voltage-drop';
import { formatSize, isKcmil } from '@/lib/verified/awg';
import type { Material, SizeKey } from '@/lib/verified/awg';
import { VOLTAGE_DROP_NOTE } from '@/lib/verified/nec-continuous-load-2023';

const CALC = `calc:${ENGINE_ID}`;
const TABLES = 'nec-ch9-t8-t9';
const AMP = 'nec-310-16';
const NOTE = 'nec-continuous-load';
const NOTE_PCT = VOLTAGE_DROP_NOTE.feederPct;
const LINK = 'text-ink underline decoration-cut-line decoration-2 underline-offset-[3px] hover:text-cut-deep';
const SIG = { sig: NEC_SIG };

type PfChoice = '1' | '0.85' | 'worst';

/** The heater of the steps below the board: 20 A, 100 ft from the panel, on 240 V. */
const START = { circuit: 'single' as NecCircuit, volts: 240, amps: 20, feet: 100, size: '12' as SizeKey, material: 'Cu' as Material, pf: '1' as PfChoice };

const AMPS_ERROR = 'From above 0 A to 10,000 A.';
const FEET_ERROR = 'From 1 to 5,000 ft.';

interface Term {
  key: string;
  symbol: ReactNode;
  value?: ReactNode;
  meaning: ReactNode;
  color?: string;
}

export function FormulaBoard() {
  const [circuit, setCircuitState] = useState<NecCircuit>(START.circuit);
  const [volts, setVolts] = useState(START.volts);
  const [ampsText, setAmpsText] = useState(String(START.amps));
  const [feetText, setFeetText] = useState(String(START.feet));
  // the board keeps the last figures that made sense while a field is being retyped
  const [amps, setAmps] = useState(START.amps);
  const [feet, setFeet] = useState(START.feet);
  const [size, setSize] = useState<SizeKey>(START.size);
  const [material, setMaterialState] = useState<Material>(START.material);
  const [pf, setPf] = useState<PfChoice>(START.pf);

  const fit = (c: NecCircuit, m: Material) => {
    const sizes = necDropSizes(c, m);
    if (!sizes.includes(size)) setSize(isKcmil(size) ? sizes[sizes.length - 1] : sizes[0]);
  };
  const setCircuit = (next: NecCircuit) => {
    setCircuitState(next);
    if (!NEC_QUICK_VOLTS[next].includes(volts)) setVolts(NEC_QUICK_VOLTS[next][0]);
    fit(next, material);
  };
  const setMaterial = (next: Material) => {
    setMaterialState(next);
    fit(circuit, next);
  };
  const ampsOk = (v: number) => v > 0 && v <= NEC_AMPS_MAX;
  const feetOk = (v: number) => v >= NEC_LENGTH_MIN_FT && v <= NEC_LENGTH_MAX_FT;
  const typeAmps = (text: string) => {
    setAmpsText(text);
    const v = fieldNumber(text);
    if (ampsOk(v)) setAmps(v);
  };
  const typeFeet = (text: string) => {
    setFeetText(text);
    const v = fieldNumber(text);
    if (feetOk(v)) setFeet(v);
  };
  const ampsError = ampsOk(fieldNumber(ampsText)) ? undefined : AMPS_ERROR;
  const feetError = feetOk(fieldNumber(feetText)) ? undefined : FEET_ERROR;

  const dc = circuit === 'dc';
  const three = circuit === 'three';
  const powerFactor: NecPf = pf === 'worst' ? 'worst' : Number(pf);
  const input: NecDropInput = { circuit, size, material, raceway: 'pvc', pf: powerFactor, volts, amps, lengthFt: feet };
  const run = necDrop(input);
  if (!run) return null;
  const ampacity = necAmpacity(size, material, amps, 75);
  const best = necMinSize({ ...input }, NOTE_PCT, 75)?.found ?? null;
  const metal = material === 'Cu' ? 'copper' : 'aluminum';
  const factor = <Num v={2} src={CALC} />;
  const sizes = necDropSizes(circuit, material);

  // = only when the terms as shown give the result as shown
  const product = (necFactor(circuit) * amps * asShown(run.z) * feet) / 1000;
  const equals = asShown(product) === asShown(run.vdVolts) ? '=' : '≈';

  const terms: Term[] = [
    { key: 'vd', symbol: 'VD', value: <Val v={run.vdVolts} unit="V" src={CALC} format={SIG} />, meaning: 'volts lost in the wire' },
    { key: 'k', symbol: three ? '√3' : factor, meaning: three ? 'for the three phases' : 'out and back' },
    { key: 'i', symbol: 'I', value: <Val v={amps} unit="A" src="input" />, meaning: 'the load’s current' },
    {
      key: 'z',
      symbol: dc ? 'R' : 'Z',
      value: <Val v={run.z} unit="Ω" src={CALC} format={SIG} />,
      meaning: 'per 1,000 ft of wire',
      color: material === 'Cu' ? RUN_COPPER : RUN_ALUMINUM,
    },
    { key: 'l', symbol: 'L', value: <Val v={feet} unit="ft" src="input" />, meaning: 'the run, one way' },
    { key: 'kft', symbol: '1,000', meaning: 'feet the ohms are listed for' },
  ];
  const operators = ['=', '×', '×', '×', '÷'];

  const calculator = `/calculators/voltage-drop-calculator?${buildQuery({
    mode: 'check',
    circuit,
    volts,
    load: amps,
    loadUnit: 'A',
    pf: dc || pf === 'worst' ? null : pf,
    conduit: dc ? null : 'pvc',
    material,
    size,
    length: feet,
    lengthUnit: 'ft',
  })}`;

  return (
    <div>
      <div className="flex flex-wrap gap-x-4 gap-y-5 xl:justify-between">
        <Segmented
          name="board-circuit"
          legend="Circuit"
          value={circuit}
          options={[
            { value: 'single', label: 'Single-phase' },
            { value: 'three', label: 'Three-phase' },
            { value: 'dc', label: 'DC' },
          ]}
          onChange={setCircuit}
        />
        <div className="grid grid-cols-[6rem_5.25rem_5.25rem] gap-x-3">
          <Field id="board-volts" label="Volts">
            <SelectInput id="board-volts" value={String(volts)} onChange={(v) => setVolts(Number(v))}>
              {NEC_QUICK_VOLTS[circuit].map((v) => (
                <option key={v} value={v} data-src={CALC}>
                  {v}
                </option>
              ))}
            </SelectInput>
          </Field>
          <Field id="board-amps" label="Amps" error={ampsError}>
            <TextInput id="board-amps" value={ampsText} onChange={typeAmps} error={ampsError} describedById={describedBy('board-amps', ampsError, false)} />
          </Field>
          <Field id="board-feet" label="Feet" error={feetError}>
            <TextInput id="board-feet" value={feetText} onChange={typeFeet} error={feetError} describedById={describedBy('board-feet', feetError, false)} />
          </Field>
        </div>
        <Segmented
          name="board-metal"
          legend="Conductor"
          value={material}
          options={[
            { value: 'Cu', label: 'Copper' },
            { value: 'Al', label: 'Aluminum' },
          ]}
          onChange={setMaterial}
        />
        <div className="w-[9rem]">
          <Field id="board-size" label="Wire size">
            <SelectInput id="board-size" value={size} onChange={setSize}>
              {sizes.map((s) => (
                <option key={s} value={s} data-size={s}>
                  {formatSize(s)}
                </option>
              ))}
            </SelectInput>
          </Field>
        </div>
        {!dc && (
          <div className="w-[10.5rem]">
            <Field id="board-pf" label="Power factor">
              <SelectInput id="board-pf" value={pf} onChange={(v) => setPf(v as PfChoice)} words>
                <option value="1" data-src={CALC}>
                  1, a heater
                </option>
                <option value="0.85" data-src={CALC}>
                  0.85, a motor
                </option>
                <option value="worst">Not known</option>
              </SelectInput>
            </Field>
          </div>
        )}
      </div>

      {/* wide screens: the terms in a row, value and meaning under each */}
      <div aria-hidden="true" data-src={CALC} className="mt-9 hidden border-t-2 border-ink pt-7 md:grid md:grid-cols-[repeat(5,auto_auto)_auto] md:justify-between md:gap-x-1">
        {terms.map((t, i) => (
          <Fragment key={t.key}>
            <div className="viz-term flex flex-col" style={{ animationDelay: `${i * 80}ms` }}>
              <span
                className="font-display text-[clamp(38px,5.4vw,70px)] font-extrabold leading-none tracking-[-0.04em] transition-colors duration-300"
                style={{ color: t.color ?? '#111111' }}
              >
                {t.symbol}
              </span>
              <span className="mt-4 h-7 whitespace-nowrap font-figures text-[17px] font-semibold leading-7 tracking-[-0.04em] text-ink lg:text-[20px]">{t.value}</span>
              <span className="mt-1 max-w-[8.5rem] text-[14px] leading-snug text-cut-muted">{t.meaning}</span>
            </div>
            {i < operators.length && (
              <span className="viz-term pt-[0.12em] font-display text-[clamp(26px,3.4vw,44px)] font-medium leading-none text-[#8a8178]" style={{ animationDelay: `${i * 80 + 40}ms` }}>
                {i === 0 ? equals : operators[i]}
              </span>
            )}
          </Fragment>
        ))}
      </div>

      {/* phones: the formula on one line, its terms as a list */}
      <div aria-hidden="true" data-src={CALC} className="mt-8 border-t-2 border-ink pt-5 md:hidden">
        <p className="whitespace-nowrap font-display text-[clamp(21px,7.1vw,34px)] font-extrabold leading-none tracking-[-0.03em] text-ink">
          VD {equals} {three ? '√3' : factor} × I × <span style={{ color: material === 'Cu' ? RUN_COPPER : RUN_ALUMINUM }}>{dc ? 'R' : 'Z'}</span> × L ÷ 1,000
        </p>
        <div className="mt-5">
          {[terms[2], terms[3], terms[4], terms[0]].map((t) => (
            <div key={t.key} className={clsx('flex items-baseline gap-3 border-b border-cut-rule py-2', t.key === 'vd' && 'border-b-0 border-t border-t-ink pt-3')}>
              <span className="w-9 font-display text-[21px] font-extrabold leading-none" style={{ color: t.color ?? '#111111' }}>
                {t.symbol}
              </span>
              <span className="flex-1 text-[14px] text-cut-muted">{t.meaning}</span>
              <span className={clsx('whitespace-nowrap font-figures tracking-[-0.03em]', t.key === 'vd' ? 'text-[24px] font-semibold' : 'text-[16px]')}>{t.value}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-6 grid gap-x-14 gap-y-3 text-[16.5px] leading-[1.6] text-ink lg:mt-8 lg:grid-cols-2">
        <p role="status" data-src={CALC}>
          {run.overSupply ? (
            <>The drop would be larger than the supply, so this wire cannot deliver that current. Choose a larger size or a shorter run.</>
          ) : (
            <>
              <span data-size={size} className="whitespace-nowrap">
                {formatSize(size)}
              </span>{' '}
              {metal} loses{' '}
              <strong>
                <Val v={run.vdVolts} unit="V" src={CALC} format={SIG} />
              </strong>{' '}
              of the <Val v={volts} unit="V" src="input" />: <Num v={100} src={CALC} /> × <Num v={run.vdVolts} src={CALC} format={SIG} /> ÷ <Num v={volts} src="input" /> ={' '}
              <strong>
                <Val v={run.vdPct} unit="%" src={CALC} format={SIG} />
              </strong>
              .{' '}
              {!ampacity.ok ? (
                <>
                  This size is also too small for the current: with <Val v={75} unit="°C" src={AMP} /> terminals the NEC allows it{' '}
                  <Val v={ampacity.allowedA ?? 0} unit="A" src={CALC} />.{' '}
                </>
              ) : null}
              {asShown(run.vdPct) <= NOTE_PCT && ampacity.ok ? (
                <>
                  That is within the <Val v={NOTE_PCT} unit="%" src={NOTE} /> of the NEC&apos;s informational notes.
                </>
              ) : best ? (
                <>
                  To stay within <Val v={NOTE_PCT} unit="%" src={NOTE} />, use{' '}
                  <strong>
                    <span data-size={best.input.size} className="whitespace-nowrap">
                      {formatSize(best.input.size)}
                    </span>
                  </strong>
                  .
                </>
              ) : (
                <>
                  No single size stays within <Val v={NOTE_PCT} unit="%" src={NOTE} />.
                </>
              )}
            </>
          )}{' '}
          <Link href={calculator} className={LINK} rel="nofollow">
            Open this run in the calculator
          </Link>
        </p>
        <p data-src={TABLES}>
          {dc ? (
            <>
              <strong>R</strong> is the resistance of stranded wire in NEC Chapter 9 Table <Num v={8} src={TABLES} />.
            </>
          ) : (
            <>
              <strong>Z</strong> comes from NEC Chapter 9 Table <Num v={9} src={TABLES} />, for wire in PVC conduit:{' '}
              {pf === 'worst' ? (
                <>
                  √(<Num v={run.r} src={TABLES} format={{ sig: tableSig(run.rTable) }} />² + <Num v={run.x} src={TABLES} format={{ sig: 2 }} />²)
                </>
              ) : (
                <>
                  R × PF + X × sin(arccos PF) = <Num v={run.r} src={TABLES} format={{ sig: tableSig(run.rTable) }} /> × <Num v={Number(pf)} src="input" /> +{' '}
                  <Num v={run.x} src={TABLES} format={{ sig: 2 }} /> × <Num v={Math.sin(Math.acos(Number(pf)))} src={CALC} format={{ upTo: 3 }} />
                </>
              )}{' '}
              = <Val v={run.z} unit="Ω" src={CALC} format={SIG} />.
            </>
          )}
        </p>
      </div>
    </div>
  );
}
