// Tables for the conduit of a service's wires (WSZ-049; src/lib/service-conduit.ts): the trade size for the wires of one
// rating, the same for every Table 310.12 rating, and what three utilities ask for where they pull the cable themselves.
import { clsx } from 'clsx';
import { DataTable, RSTICKY_TD, RSTICKY_TH, RTD, RTH } from './DataTable';
import { Size } from './Size';
import { Val } from './Val';
import { CONDUIT_FILL_DOMAIN, SERVICE_CONDUIT_ROWS, SERVICE_RACEWAYS, tradeFor } from '@/lib/service-conduit';
import type { ServiceConduitRow, ServiceWire } from '@/lib/service-conduit';
import type { TradeSize } from '@/lib/verified/nec-annex-c';
import { UTILITIES, utilityRow } from '@/lib/verified/utility-service-conduit';

const FILL = CONDUIT_FILL_DOMAIN;
const SVC = 'nec-310-12';

/** A trade size inside a sentence: "trade size 1-1/2 (metric 41)". */
export function Trade({ t, metric = false }: { t: TradeSize; metric?: boolean }) {
  return (
    <span data-src={FILL}>
      trade size <span className="whitespace-nowrap">{t.trade}</span>
      {metric && (
        <>
          {' '}
          (<span className="whitespace-nowrap">metric {t.metric}</span>)
        </>
      )}
    </span>
  );
}

/** The smallest trade size for three of each wire, by raceway. */
export function WireConduitTable({ id, wires }: { id: string; wires: ServiceWire[] }) {
  return (
    <DataTable id={id} variant="ruled" dense src={FILL} caption="Smallest trade size for three conductors, NEC 2023 Annex C">
      <thead>
        <tr>
          <th scope="col" className={clsx(RTH, RSTICKY_TH)}>
            Conductors
          </th>
          {SERVICE_RACEWAYS.map((r) => (
            <th key={r.id} scope="col" className={RTH}>
              {r.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {wires.map((w) => (
          <tr key={`${w.material}-${w.size}-${w.concentric ? 'concentric' : 'compact'}`}>
            <th scope="row" className={RSTICKY_TD} data-src={FILL}>
              <Size s={w.size} /> {w.material === 'cu' ? 'Cu' : 'Al'}
              <span className="block font-display text-[13px] font-normal text-cut-muted">
                {w.material === 'cu' ? 'THHN, THWN-2' : `XHHW-2, ${w.concentric ? 'concentric' : 'compact'}`}
              </span>
            </th>
            {SERVICE_RACEWAYS.map((r) => (
              <td key={r.id} className={RTD}>
                {tradeFor(r.id, w).trade}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </DataTable>
  );
}

/** The largest of a rating's trade sizes in EMT, RMC and Schedule 40 PVC: it holds the three wires in all of them. */
function commonTrade(m: ServiceConduitRow['cu']): TradeSize {
  return [m.emt, m.rmc, m['pvc-40']].reduce((a, b) => (b.metric > a.metric ? b : a));
}
/** The ratings whose wires fit a smaller trade size in EMT than the column shows. */
const SMALLER_IN_EMT = SERVICE_CONDUIT_ROWS.flatMap((r) =>
  (['cu', 'al'] as const).filter((m) => r[m].emt.trade !== commonTrade(r[m]).trade).map((m) => ({ r, m, emt: r[m].emt })),
);
if (SMALLER_IN_EMT.length !== 1) throw new Error('service conduit chart: the EMT note no longer names one rating');

/** Every Table 310.12 rating: the wires and the conduit for three of them, copper and aluminum. */
export function ServiceConduitChart() {
  const note = SMALLER_IN_EMT[0];
  return (
    <div className="space-y-3">
      <DataTable
        id="service-conduit"
        variant="ruled"
        dense
        wrapLabels
        src={FILL}
        caption="Conduit trade size for a dwelling service's three conductors: Table 310.12 wire sizes, NEC 2023 Annex C counts"
      >
        <thead>
          <tr>
            <th scope="col" rowSpan={2} className={clsx(RTH, RSTICKY_TH)}>
              Service
            </th>
            <th scope="colgroup" colSpan={2} className={clsx(RTH, '!text-center')}>
              Copper, THWN-2
            </th>
            <th scope="colgroup" colSpan={2} className={clsx(RTH, '!text-center')}>
              Aluminum, XHHW-2
            </th>
          </tr>
          <tr>
            {(['cu', 'al'] as const).flatMap((m) => [
              <th key={`${m}-common`} scope="col" className={clsx(RTH, 'sm:!min-w-0')}>
                EMT, RMC, PVC 40
              </th>,
              <th key={`${m}-80`} scope="col" className={clsx(RTH, 'sm:!min-w-0')}>
                PVC 80
              </th>,
            ])}
          </tr>
        </thead>
        <tbody>
          {SERVICE_CONDUIT_ROWS.map((r) => (
            <tr key={r.service.ratingA}>
              <th scope="row" className={RSTICKY_TD}>
                <Val v={r.service.ratingA} unit="A" src={SVC} />
                <span className="block font-figures text-[13px] font-normal text-cut-muted" data-src={SVC}>
                  <span className="whitespace-nowrap">
                    <span data-size={r.service.cu}>{r.service.cu}</span> Cu,
                  </span>{' '}
                  <span className="whitespace-nowrap">
                    <span data-size={r.service.alCca}>{r.service.alCca}</span> Al
                  </span>
                </span>
              </th>
              {(['cu', 'al'] as const).flatMap((m) => [
                <td key={`${m}-common`} className={RTD}>
                  {commonTrade(r[m]).trade}
                </td>,
                <td key={`${m}-80`} className={RTD}>
                  {r[m]['pvc-80'].trade}
                </td>,
              ])}
            </tr>
          ))}
        </tbody>
      </DataTable>
      <p className="text-[15px] leading-[1.6] text-[#333333]" data-src={FILL}>
        RMC is rigid metal conduit. At <Val v={note.r.service.ratingA} unit="A" src={SVC} />, three{' '}
        <Size s={note.m === 'cu' ? note.r.service.cu : note.r.service.alCca} /> {note.m === 'cu' ? 'copper' : 'aluminum'} conductors fit{' '}
        <Trade t={note.emt} /> in EMT.
      </p>
    </div>
  );
}

const ASKED = [100, 200, 400] as const;

/** What PG&E, Idaho Power and Puget Sound Energy ask the customer to install for an underground service. */
export function UtilityConduitTable() {
  return (
    <DataTable id="utility-conduit" variant="ruled" dense wrapLabels src={UTILITIES[0].domain} caption="Conduit three utilities ask for on a residential underground service, inches">
      <thead>
        <tr>
          <th scope="col" className={clsx(RTH, RSTICKY_TH)}>
            Utility
          </th>
          {ASKED.map((a) => (
            <th key={a} scope="col" className={RTH}>
              <Val v={a} unit="A" src={UTILITIES[0].domain} />
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {UTILITIES.map((u) => (
          <tr key={u.id}>
            <th scope="row" className={clsx(RSTICKY_TD, '!font-display')} data-src={u.domain}>
              {u.utility}
              <span className="block text-[13px] font-normal text-cut-muted">{u.region}</span>
            </th>
            {ASKED.map((a) => {
              const row = utilityRow(u, a);
              return (
                <td key={a} className={RTD} data-src={u.domain}>
                  {row ? (
                    <>
                      {row.trade} in
                      {row.exception_trade && <span className="block font-display text-[13px] text-cut-muted">or {row.exception_trade} in</span>}
                      {row.minimum && <span className="block font-display text-[13px] text-cut-muted">at least</span>}
                    </>
                  ) : (
                    '–'
                  )}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </DataTable>
  );
}
