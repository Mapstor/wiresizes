// WSZ-055 (D-54): result links shared from voltagedropcalculator.org, whose addresses redirect here with their query. Each opens
// the circuit it was made for: the same fields under this site's names, and with them the answer that site gave.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { movedDropLink, movedLightLink, movedResistorLink } from '../src/lib/moved-links';
import { asShown, necDrop } from '../src/lib/calculations/nec-voltage-drop';
import type { NecCircuit } from '../src/lib/calculations/nec-voltage-drop';
import { lightRun, lightShown } from '../src/lib/calculations/lighting-run';
import { droppingResistor, readResistors, seriesCircuit, siValue } from '../src/lib/calculations/resistor-circuits';
import type { SizeKey } from '../src/lib/verified/awg';

const read = (f: (q: URLSearchParams) => URLSearchParams, query: string) => Object.fromEntries(f(new URLSearchParams(query)));

test('a voltage drop link keeps its circuit, load, length, wire and temperature', () => {
  const old = 'system=3ph&volts=480&amps=100&length=250&unit=ft&material=cu&size=3&solid=0&sets=1&raceway=steel&pf=0.85&temp=75&col=75&target=3';
  assert.deepEqual(read(movedDropLink, old), {
    mode: 'check',
    loadUnit: 'A',
    circuit: 'three',
    volts: '480',
    load: '100',
    length: '250',
    lengthUnit: 'ft',
    material: 'Cu',
    size: '3',
    solid: 'no',
    sets: '1',
    conduit: 'steel',
    pf: '0.85',
    temp: '75',
    terminals: '75',
  });
  // a power factor that site called "worst" is one the reader doesn't know; its 90 °C column has no terminals here
  const dc = read(
    movedDropLink,
    'system=dc&volts=12&amps=10&length=7.62&unit=m&material=al&size=10&solid=1&sets=2&raceway=pvc&pf=worst&temp=40&col=90&target=5',
  );
  assert.deepEqual([dc.circuit, dc.lengthUnit, dc.material, dc.solid, dc.sets, dc.temp], ['dc', 'm', 'Al', 'yes', '2', '40']);
  assert.ok(!('pf' in dc) && !('terminals' in dc) && !('target' in dc));
  // the circuit that site opened with: 20 A at 120 V over 100 ft of 12 AWG in PVC, 6.67 % in both engines
  const start = read(
    movedDropLink,
    'system=1ph&volts=120&amps=20&length=100&unit=ft&material=cu&size=12&solid=0&sets=1&raceway=pvc&pf=worst&temp=75&col=75&target=3',
  );
  const run = necDrop({
    circuit: start.circuit as NecCircuit,
    material: 'Cu',
    raceway: 'pvc',
    pf: 'worst',
    tempC: 75,
    volts: Number(start.volts),
    amps: Number(start.load),
    lengthFt: Number(start.length),
    sets: 1,
    size: start.size as SizeKey,
  });
  assert.equal(run && asShown(run.vdPct), 6.67);
});

test('a landscape lighting link keeps its lights', () => {
  const now = read(movedLightLink, 'sys=24&v=24&awg=10&layout=chain&n=12&w=7&first=30&gap=15');
  assert.deepEqual(now, { system: '24', supply: '24', size: '10', placement: 'along', lights: '12', watts: '7', first: '30', gap: '15' });
  assert.equal(read(movedLightLink, 'sys=12&v=13&awg=12&layout=end&n=4&w=20&first=80&gap=20').placement, 'end');
  // the example both sites open with: the eighth light at 10.81 V
  const eight = read(movedLightLink, 'sys=12&v=12&awg=12&layout=chain&n=8&w=5&first=20&gap=20');
  const run = lightRun({
    system: 12,
    supplyV: Number(eight.supply),
    size: '12',
    placement: 'along',
    lights: Number(eight.lights),
    watts: Number(eight.watts),
    firstFt: Number(eight.first),
    gapFt: Number(eight.gap),
  });
  assert.equal(run && lightShown(run.last.volts), 10.81);
});

test('a resistor link keeps its circuit, a dropping resistor its load', () => {
  const series = 'mode=series&v=24&r=1.2k,1.5k,3.3k';
  assert.deepEqual(read(movedResistorLink, series), { mode: 'series', v: '24', r: '1.2k,1.5k,3.3k' });
  assert.deepEqual(
    seriesCircuit(24, readResistors('1.2k,1.5k,3.3k'))?.each.map((r) => siValue(r.volts, 'V').v),
    [4.8, 6, 13.2],
  );
  const drop = read(movedResistorLink, 'mode=drop&vs=12&vl=9&i=0.5&iu=a&load=device');
  assert.deepEqual(drop, { mode: 'lower', supply: '12', needs: '9', amps: '0.5', unit: 'A', load: 'device' });
  assert.equal(droppingResistor({ kind: 'device', supplyV: 12, loadV: 9, amps: 0.5 })?.ohms, 6);
  assert.equal(read(movedResistorLink, 'mode=drop&vs=12&vl=3.2&i=20&iu=ma&load=led').unit, 'mA');
});

test('an Ohm’s law link becomes a circuit of one resistor, whichever of the three it asked for', () => {
  assert.deepEqual(read(movedResistorLink, 'mode=ohm&solve=v&i=20&iu=ma&r=470'), { mode: 'series', v: '9.4', r: '470' });
  assert.deepEqual(read(movedResistorLink, 'mode=ohm&solve=i&v=12&r=4.7k'), { mode: 'series', v: '12', r: '4700' });
  assert.deepEqual(read(movedResistorLink, 'mode=ohm&solve=r&v=12&i=2&iu=a'), { mode: 'series', v: '12', r: '6' });
});

test('links of this site, and addresses with other parameters, pass through as they are', () => {
  for (const [f, query] of [
    [
      movedDropLink,
      'mode=find&circuit=three&volts=208&load=30&loadUnit=A&conduit=pvc&material=Cu&target=3&sets=1&length=150&lengthUnit=ft&temp=75&tempUnit=C',
    ],
    [movedDropLink, 'utm_source=newsletter'],
    [movedLightLink, 'system=12&supply=12&size=12&lights=14&watts=5&placement=along&first=20&gap=20&lowest=10.8'],
    [movedResistorLink, 'mode=parallel&v=12&r=4%2C+6%2C+12'],
    [movedResistorLink, 'mode=lower&load=led&supply=12&needs=3.2&amps=20&unit=mA'],
  ] as const) {
    const q = new URLSearchParams(query);
    assert.equal(f(q), q);
  }
});
