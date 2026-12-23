// The conduit of a practice question's answer (WSZ-058): the question's wires lying in the size that is asked for, to scale.
import { ConduitCut } from '@/components/look/ConduitCut';
import type { CutWires } from '@/components/look/ConduitCut';
import { insideDiameter, wireDiameter } from '@/lib/calculations/fill-areas';
import type { AnswerFigure } from '@/lib/practice/types';
import { formatSize } from '@/lib/verified/awg';
import { conductorType } from '@/lib/verified/nec-annex-c';
import { table8Row } from '@/lib/verified/nec-ch9-table8';

export default function AnswerConduit({ figure: f, id }: { figure: AnswerFigure; id: string }) {
  const inside = insideDiameter(f.racewayId, f.trade);
  const wires = f.wires.map((w) => ({ n: w.n, od: wireDiameter(f.typeId, w.size), cu: table8Row(w.size)?.od_in ?? null }));
  if (inside === null || wires.some((w) => w.od === null)) return null;
  return (
    <ConduitCut
      id={id}
      racewayId={f.racewayId}
      trade={f.trade}
      insideIn={inside}
      wires={wires as CutWires[]}
      label={`The conduit cut across, with ${f.wires.map((w) => `${w.n} ${formatSize(w.size)}`).join(' and ')} ${conductorType(f.typeId).label} wires lying in it, to scale`}
    />
  );
}
