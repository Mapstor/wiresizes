// A formula set in the figures font (WSZ-052), with its root signs from the text font: the figures font draws √ so small
// that √3 reads as v3.
import { Fragment } from 'react';

export function FormulaText({ t }: { t: string }) {
  return (
    <>
      {t.split('√').map((part, i) => (
        <Fragment key={i}>
          {i > 0 && <span className="font-display">√</span>}
          {part}
        </Fragment>
      ))}
    </>
  );
}
