// SER cable by its numbers (WSZ-051; src/lib/ser-cable.ts): the name of one cable, the table of every aluminum cable
// Southwire lists (service entrance page, #ser-cable), and the short table of the cables for one rating, by use, on the
// amp guides.
import type { ReactNode } from 'react';
import { clsx } from 'clsx';
import { DataTable, RSTICKY_TD, RSTICKY_TH, RTD, RTH } from './DataTable';
import { Num } from './Num';
import { Size } from './Size';
import { Val } from './Val';
import { SER_CABLES, SER_DOMAIN } from '@/lib/ser-cable';
import type { SerCable } from '@/lib/ser-cable';

const SER = SER_DOMAIN;
const AMP = 'nec-310-16';
const OCPD = 'nec-240-ocpd';
const SVC = 'nec-310-12';

/** "2-2-2-4", kept on one line. */
export function SerName({ cable, name }: { cable?: SerCable; name?: string }) {
  return (
    <span className="whitespace-nowrap" data-src={SER}>
      {cable ? cable.name : name}
    </span>
  );
}

/** Every aluminum SER cable of the list: its ampacity at 60 and 75 °C, its breaker on a subpanel's feeder where the 75 °C
    column applies, and the rating Table 310.12 gives the size on a service, or a feeder, that carries a whole dwelling. */
export function SerCableTable({ id }: { id: string }) {
  return (
    <DataTable id={id} variant="ruled" dense wrapLabels src={AMP} caption="Aluminum SER cable, in amperes: its ampacity at 60 °C and 75 °C (Table 310.16), the largest breaker on a subpanel feeder at 75 °C, and the dwelling rating of Table 310.12">
      <thead>
        <tr>
          <th scope="col" className={clsx(RTH, RSTICKY_TH)}>
            Cable
          </th>
          <th scope="col" className={RTH}>
            <Val v={60} unit="°C" src={AMP} />
          </th>
          <th scope="col" className={RTH}>
            <Val v={75} unit="°C" src={AMP} />
          </th>
          <th scope="col" className={RTH}>
            Subpanel breaker
          </th>
          <th scope="col" className={RTH}>
            Whole dwelling
          </th>
        </tr>
      </thead>
      <tbody>
        {SER_CABLES.map((r) => (
          <tr key={r.name}>
            <th scope="row" className={RSTICKY_TD}>
              <SerName cable={r} />
              <span className="block font-display text-[13px] font-normal text-cut-muted" data-src={SER}>
                ground <Size s={r.ground} />
              </span>
            </th>
            <td className={RTD}>
              <Num v={r.a60} src={AMP} />
            </td>
            <td className={RTD}>
              <Num v={r.a75} src={AMP} />
            </td>
            <td className={RTD}>
              <Num v={r.breakerA} src={OCPD} />
            </td>
            <td className={RTD}>{r.serviceA === null ? '–' : <Num v={r.serviceA} src={SVC} />}</td>
          </tr>
        ))}
      </tbody>
    </DataTable>
  );
}

export interface SerUse {
  key: string;
  use: ReactNode;
  useSrc: string;
  cable: SerCable;
  /** The ampacity that decides it, A: the 75 or the 60 °C column. */
  amps: number;
  columnC: 60 | 75;
}

/** The cables for one rating, by use. */
export function SerByUseTable({ id, caption, rows }: { id: string; caption: string; rows: SerUse[] }) {
  return (
    <DataTable id={id} variant="ruled" dense wrapLabels src={AMP} caption={caption}>
      <thead>
        <tr>
          <th scope="col" className={clsx(RTH, RSTICKY_TH)}>
            Use
          </th>
          <th scope="col" className={RTH}>
            SER cable
          </th>
          <th scope="col" className={RTH}>
            Carries
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.key}>
            <th scope="row" className={clsx(RSTICKY_TD, '!whitespace-normal !font-display !font-normal')} data-src={r.useSrc}>
              {r.use}
            </th>
            <td className={RTD}>
              <SerName cable={r.cable} />
            </td>
            <td className={RTD}>
              <Val v={r.amps} unit="A" src={AMP} />
              <span className="block font-display text-[13px] text-cut-muted">
                at <Val v={r.columnC} unit="°C" src={AMP} />
              </span>
            </td>
          </tr>
        ))}
      </tbody>
    </DataTable>
  );
}
