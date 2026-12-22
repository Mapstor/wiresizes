'use client';

// How deep to bury it (WSZ-056): what lies in the ground, what it feeds, where it runs and the conduit's size give the cover of
// NEC 2023 Table 300.5(A) with its Note 4, and the depth to dig. The drawing shows the chosen run in every place at once and
// moves to its new depths; a tap on a place picks it. Server-rendered for PVC conduit under a lawn.
import { useState } from 'react';
import type { ReactNode } from 'react';
import { Val } from '@/components/content/Val';
import { BuriedRun } from '@/components/look/BuriedRun';
import { Field, SelectInput } from '@/components/look/Form';
import { BURY_START, BURY_TRADES, CIRCUIT_NAMES, METHOD_NAMES, PICK_PLACES, PLACE_NAMES, RUN_CIRCUITS, RUN_METHODS, RUN_PLACES, boreOf, coversOf } from '@/lib/burial-page';
import { BURIAL_DEPTH_CALC, digDepth, runCover, runOutside, tapeInches } from '@/lib/calculations/burial-depth';
import type { RunCircuit, RunCover, RunMethod, RunPlace } from '@/lib/calculations/burial-depth';
import { CONCRETE, NEC_300_5_DOMAIN } from '@/lib/verified/nec-300-5';

const SRC = NEC_300_5_DOMAIN;
const CALC = BURIAL_DEPTH_CALC;

export function BurialDepthFinder({ source }: { source: ReactNode }) {
  const [method, setMethod] = useState<RunMethod>(BURY_START.method);
  const [circuit, setCircuit] = useState<RunCircuit>(BURY_START.circuit);
  const [place, setPlace] = useState<RunPlace>(BURY_START.place);
  const [trade, setTrade] = useState(BURY_START.trade);
  const run = runCover(method, circuit, place);
  const covers = coversOf(method, circuit);
  const bore = boreOf(method, trade);
  const inches = run.cover.inches;
  const name = METHOD_NAMES[method].head;

  return (
    <div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-4 sm:gap-x-6 lg:grid-cols-4 lg:gap-x-8">
        <Field id="bury-method" label="What you bury">
          <SelectInput id="bury-method" value={method} onChange={(v) => setMethod(v as RunMethod)} words>
            {RUN_METHODS.map((m) => (
              <option key={m} value={m}>
                {METHOD_NAMES[m].pick}
              </option>
            ))}
          </SelectInput>
        </Field>
        <Field id="bury-place" label="Where it runs">
          <SelectInput id="bury-place" value={place} onChange={(v) => setPlace(v as RunPlace)} words>
            {PICK_PLACES.map((p) => (
              <option key={p} value={p} data-src={SRC}>
                {PLACE_NAMES[p].pick}
              </option>
            ))}
          </SelectInput>
        </Field>
        <Field id="bury-circuit" label="What it feeds">
          <SelectInput id="bury-circuit" value={circuit} onChange={(v) => setCircuit(v as RunCircuit)} words>
            {RUN_CIRCUITS.map((c) => (
              <option key={c} value={c} data-src={SRC}>
                {CIRCUIT_NAMES[c]}
              </option>
            ))}
          </SelectInput>
        </Field>
        {bore && (
          <Field id="bury-trade" label="Conduit trade size">
            <SelectInput id="bury-trade" value={trade} onChange={setTrade}>
              {BURY_TRADES.map((t) => (
                <option key={t} value={t} data-src={runOutside(method, t)?.domain}>
                  {t}
                </option>
              ))}
            </SelectInput>
          </Field>
        )}
      </div>

      <p
        role="status"
        className="mt-6 text-balance font-display text-[25px] font-extrabold leading-[1.12] tracking-[-0.025em] text-ink sm:text-[34px] lg:text-[42px] lg:leading-[1.05]"
        data-src={SRC}
      >
        {run.onlyInRaceway ? 'Cable' : name} {PLACE_NAMES[place].head}:{' '}
        {run.onlyInRaceway ? (
          'only inside conduit'
        ) : inches === 0 ? (
          'no minimum depth'
        ) : (
          <>
            at least <Val v={inches} unit="in" src={SRC} /> deep
          </>
        )}
      </p>

      <BuriedRun
        id="buried"
        className="mt-6"
        cover={covers}
        method={method}
        od={bore?.od ?? null}
        inside={bore?.inside ?? null}
        chosen={place}
        onPick={setPlace}
        label={`The ground cut open along the trench: ${name} at its minimum depth ${RUN_PLACES.map((p) => `${PLACE_NAMES[p].head} ${covers[p]} in`).join(', ')}. Depths to scale.`}
      />

      <div className="mt-5 border-t-2 border-ink pt-4 text-[16.5px] leading-[1.6] text-ink md:grid md:grid-cols-2 md:gap-x-14 [&_p+p]:mt-3 md:[&_p+p]:mt-0 md:[&_p]:mb-3">
        {inches > 0 && <Dig method={method} trade={trade} inches={inches} />}
        <PlaceFact method={method} place={place} />
        <CircuitFact circuit={circuit} run={run} place={place} />
        <MethodFact method={method} place={place} />
      </div>
      {source}
    </div>
  );
}

function Dig({ method, trade, inches }: { method: RunMethod; trade: string; inches: number }) {
  const outside = runOutside(method, trade);
  if (outside === null) {
    return (
      <p data-src={SRC}>
        <strong>Dig a little deeper than that.</strong> The depth counts from the top of the cable to the top of the finished surface (Note 1), so add the cable&apos;s own thickness.
      </p>
    );
  }
  return (
    <p data-src={SRC}>
      <strong>
        Dig at least{' '}
        <span className="whitespace-nowrap" data-src={CALC}>
          {tapeInches(digDepth(inches, outside.inches))} in
        </span>
        .
      </strong>{' '}
      The depth counts from the top of the conduit to the top of the finished surface (Note 1), and trade size {trade} is <Val v={outside.inches} unit="in" src={outside.domain} format={{ fixed: 3 }} />{' '}
      thick itself.
    </p>
  );
}

function PlaceFact({ method, place }: { method: RunMethod; place: RunPlace }) {
  const other = runCover(method, 'any', 'street').cover.inches;
  switch (place) {
    case 'general':
      return (
        <p data-src={SRC}>
          <strong>This is the depth for every place the table doesn&apos;t name:</strong> lawns, gardens, fields.
        </p>
      );
    case 'dwelling-driveway':
      return (
        <p data-src={SRC}>
          <strong>Only for the driveway or parking of a one- or two-family home.</strong> Any other driveway counts as a street, <Val v={other} unit="in" src={SRC} />.
        </p>
      );
    case 'street':
      return (
        <p data-src={SRC}>
          <strong>
            <Val v={other} unit="in" src={SRC} /> whatever you bury:
          </strong>{' '}
          streets, roads, alleys, parking lots, and every driveway that isn&apos;t a one- or two-family home&apos;s.
        </p>
      );
    case 'slab':
      return (
        <p data-src={SRC}>
          <strong>
            The slab has to be at least <Val v={CONCRETE.slab} unit="in" src={SRC} /> thick
          </strong>
          , carry no vehicles and reach <Val v={CONCRETE.slabPast} unit="in" src={SRC} /> past the run on each side.
        </p>
      );
    case 'trench-concrete':
      return (
        <p data-src={SRC}>
          <strong>
            At least <Val v={CONCRETE.trench} unit="in" src={SRC} /> of concrete
          </strong>{' '}
          lies in the trench above the run, or something the inspector accepts as its equal.
        </p>
      );
    case 'building':
      return method === 'direct' ? (
        <p data-src={SRC}>
          <strong>No depth is set for that conduit,</strong> so it may lie right under the floor. Type MC or MI cable identified for direct burial needs none around it.
        </p>
      ) : (
        <p data-src={SRC}>
          <strong>Conduit may lie right under the floor.</strong> Outside the walls the depth of the next place starts.
        </p>
      );
  }
}

function CircuitFact({ circuit, run, place }: { circuit: RunCircuit; run: RunCover; place: RunPlace }) {
  if (circuit === 'any' || run.circuit === null) return null;
  const which =
    circuit === 'gfci' ? (
      <>
        a home circuit of <Val v={120} unit="V" src={SRC} /> or less with GFCI protection and a breaker of <Val v={20} unit="A" src={SRC} /> or less
      </>
    ) : (
      <>
        landscape lighting or irrigation control at <Val v={30} unit="V" src={SRC} /> or less
      </>
    );
  if (run.by === 'circuit') {
    return (
      <p data-src={SRC}>
        <strong>The circuit allows it:</strong> {which}. With any other circuit the same run needs <Val v={run.method.inches} unit="in" src={SRC} /> (Note 4).
        {circuit === 'low-voltage' && place === 'general' && ' A listed lighting system may lie shallower still where its instructions say so.'}
      </p>
    );
  }
  return run.circuit.inches > run.method.inches ? (
    <p data-src={SRC}>
      <strong>The conduit already allows less</strong> than the <Val v={run.circuit.inches} unit="in" src={SRC} /> for {which}, and the lesser depth counts (Note 4).
    </p>
  ) : (
    <p data-src={SRC}>
      <strong>The circuit makes no difference here.</strong> The table asks the same of {which}.
    </p>
  );
}

function MethodFact({ method, place }: { method: RunMethod; place: RunPlace }) {
  if (method === 'direct' && place !== 'building') {
    return (
      <p data-src={SRC}>
        <strong>Not every cable may lie in earth.</strong> Type UF may (340.10); the cable&apos;s jacket names its type.
      </p>
    );
  }
  if (method === 'emt') {
    return (
      <p data-src={SRC}>
        <strong>EMT in earth also has to meet 358.10</strong> (Note 6), which says when it needs extra protection.
      </p>
    );
  }
  return null;
}
