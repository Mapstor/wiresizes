// Result links shared from voltagedropcalculator.org (WSZ-055, D-54). That site's addresses redirect here with their query, and
// its calculators named some fields differently, so an old link would open with a field or two left at this site's start values:
// another circuit's answer without a word. Read under this site's names, it opens the circuit it was made for. A link of this
// site passes through as it is. Pure data, no JSX.
import { readOhms } from './calculations/resistor-circuits';

/** Copies `from` to `to` when the link has it; `values` renames the choices, and a choice it doesn't list is left out. */
function carry(
  from: URLSearchParams,
  to: URLSearchParams,
  names: Record<string, string>,
  values: Record<string, Record<string, string>> = {},
): URLSearchParams {
  for (const [old, now] of Object.entries(names)) {
    const value = from.get(old);
    if (value === null) continue;
    const kept = values[old] ? values[old][value] : value;
    if (kept !== undefined) to.set(now, kept);
  }
  return to;
}

/** The voltage drop calculator: system=1ph&volts=120&amps=20&length=100&unit=ft&material=cu&size=12&… */
export function movedDropLink(link: URLSearchParams): URLSearchParams {
  const systems: Record<string, string> = { '1ph': 'single', '3ph': 'three', dc: 'dc' };
  if (!link.has('amps') || !systems[link.get('system') ?? '']) return link;
  return carry(
    link,
    new URLSearchParams({ mode: 'check', loadUnit: 'A' }),
    {
      system: 'circuit',
      volts: 'volts',
      amps: 'load',
      length: 'length',
      unit: 'lengthUnit',
      material: 'material',
      size: 'size',
      solid: 'solid',
      sets: 'sets',
      raceway: 'conduit',
      pf: 'pf',
      temp: 'temp',
      col: 'terminals',
    },
    {
      system: systems,
      material: { cu: 'Cu', al: 'Al' },
      solid: { '1': 'yes', '0': 'no' },
      // "worst" was that site's word for a power factor the reader doesn't know: this site leaves it out
      ...(link.get('pf') === 'worst' ? { pf: {} } : {}),
      // its 90 °C column has no place here: no common breaker or lug has 90 °C terminals
      col: { '60': '60', '75': '75' },
    },
  );
}

/** The landscape lighting calculator: sys=12&v=12&awg=12&layout=chain&n=8&w=5&first=20&gap=20. */
export function movedLightLink(link: URLSearchParams): URLSearchParams {
  if (!link.has('sys')) return link;
  return carry(
    link,
    new URLSearchParams(),
    { sys: 'system', v: 'supply', awg: 'size', layout: 'placement', n: 'lights', w: 'watts', first: 'first', gap: 'gap' },
    { layout: { chain: 'along', end: 'end' } },
  );
}

const plain = (value: number): string => String(Number(value.toPrecision(6)));

/**
 * The resistor calculator. Its series and parallel links read the same here (mode, v, r). A dropping resistor was
 * mode=drop&vs=5&vl=3.3&i=20&iu=ma&load=device. Its Ohm's law mode (mode=ohm&solve=v&i=20&iu=ma&r=470) is a circuit of one
 * resistor here, with the voltage or the resistance it asked for worked out.
 */
export function movedResistorLink(link: URLSearchParams): URLSearchParams {
  const mode = link.get('mode');
  if (mode === 'drop') {
    return carry(
      link,
      new URLSearchParams({ mode: 'lower' }),
      { vs: 'supply', vl: 'needs', i: 'amps', iu: 'unit', load: 'load' },
      { iu: { a: 'A', ma: 'mA' } },
    );
  }
  if (mode !== 'ohm') return link;
  const known = (name: string) => {
    const value = Number(link.get(name) ?? NaN);
    return value > 0 ? value : null;
  };
  const current = known('i');
  const amps = current === null ? null : link.get('iu') === 'ma' ? current / 1000 : current;
  const ohms = readOhms(link.get('r') ?? '');
  const volts = known('v') ?? (amps !== null && ohms > 0 ? amps * ohms : null);
  const resistor = ohms > 0 ? ohms : volts !== null && amps !== null ? volts / amps : null;
  const out = new URLSearchParams({ mode: 'series' });
  if (volts !== null && resistor !== null) {
    out.set('v', plain(volts));
    out.set('r', plain(resistor));
  }
  return out;
}
