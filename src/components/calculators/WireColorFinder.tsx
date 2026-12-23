'use client';

// What does this wire's color mean (WSZ-057): a color and the place it was found give its job, whether the code fixes that or custom
// does, and what to watch for. The drawing hangs the wires that belong to the place at full length; a tap on a wire picks it.
// Server-rendered for the black wire at an outlet. Every answer comes from src/lib/wire-colors.ts.
import { useState } from 'react';
import type { ReactNode } from 'react';
import { Val } from '@/components/content/Val';
import { Field, SelectInput } from '@/components/look/Form';
import { WireFan } from '@/components/look/WireFan';
import { HIGH_LEG_CALC } from '@/lib/calculations/high-leg';
import { HIGH_LEG_VOLTS, PLACE_VOLTS, WIRE_COLORS, WIRE_PLACES, WIRE_START, wireColor, wireMeaning } from '@/lib/wire-colors';
import type { WireColor, WireMeaning, WirePlace } from '@/lib/wire-colors';
import type { FanDims } from '@/lib/wire-fan';
import { COLORED_THROUGH, COLOR_RULE_DOMAIN, CORD_RULE_DOMAIN, DC_POLARITY, HIGH_LEG, HIGH_LEG_DOMAIN, MARKED_AT_ENDS, NEUTRAL_STRIPES, PHASE_RULE_DOMAIN } from '@/lib/verified/nec-wire-colors';
import { CORD_COLOR_DOMAIN, HOT_VOLTS, NIOSH_DOMAIN, SWITCH_DOMAIN, TEST_DOMAIN } from '@/lib/verified/house-wire-colors';
import { NM_DOMAIN } from '@/lib/verified/nm-cable-southwire';
import { OWNERS_DOMAIN } from '@/lib/verified/phase-color-owners';

const CODE = COLOR_RULE_DOMAIN;
const VOLTS = 'us-nominal-voltages';

export function WireColorFinder({ dims, source }: { dims: FanDims; source: ReactNode }) {
  const [color, setColor] = useState<WireColor>(WIRE_START.color);
  const [place, setPlace] = useState<WirePlace>(WIRE_START.place);
  const { name } = wireColor(color);
  const meaning = wireMeaning(color, place);
  const spot = WIRE_PLACES.find((p) => p.id === place) ?? WIRE_PLACES[0];

  return (
    <div>
      <div className="lg:grid lg:grid-cols-[minmax(0,21rem)_minmax(0,1fr)] lg:gap-x-12">
        <div>
          <div className="grid grid-cols-[3fr_4fr] gap-x-4 gap-y-4 lg:grid-cols-1">
            <Field id="wire-color" label="Wire color">
              <SelectInput id="wire-color" value={color} onChange={(v) => setColor(v as WireColor)} words>
                {WIRE_COLORS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <Field id="wire-place" label="Where you found it">
              <SelectInput id="wire-place" value={place} onChange={(v) => setPlace(v as WirePlace)} words>
                {WIRE_PLACES.map((p) => (
                  <option key={p.id} value={p.id} data-src={VOLTS}>
                    {p.pick}
                  </option>
                ))}
              </SelectInput>
            </Field>
          </div>
          <p
            role="status"
            className="mt-6 min-h-[90px] text-balance font-display text-[27px] font-extrabold leading-[1.1] tracking-[-0.025em] text-ink sm:min-h-[75px] sm:text-[34px] lg:mt-7 lg:min-h-0 lg:text-[38px] lg:leading-[1.05]"
            data-src={VOLTS}
          >
            {name} {spot.at}: <Answer color={color} meaning={meaning} place={place} />
          </p>
        </div>
        <WireFan
          id="fan"
          className="mt-4 lg:mt-0"
          dims={dims}
          color={color}
          place={place}
          onPick={setColor}
          label={`Twelve wires led out of a conduit, each in its own insulation. ${spot.pick}: ${WIRE_COLORS.filter((c) => wireMeaning(c.id, place).usual)
            .map((c) => `${c.name.toLowerCase()} ${wireMeaning(c.id, place).tag}`)
            .join(', ')}.`}
        />
      </div>

      <div className="mt-5 grid gap-x-12 gap-y-3 border-t-2 border-ink pt-4 text-[16.5px] leading-[1.6] text-ink md:grid-cols-2 lg:grid-cols-3">
        <Rule color={color} place={place} meaning={meaning} />
        <Here color={color} place={place} meaning={meaning} />
        <p data-src={TEST_DOMAIN}>
          <strong>Test before you touch.</strong> Switch the breaker off, then test from the black wires to the grounded box and to the white wires, and from the white wires to the box.
        </p>
      </div>
      {source}
    </div>
  );
}

const V = ({ v, src = VOLTS }: { v: number; src?: string }) => <Val v={v} unit="V" src={src} />;

function Answer({ color, meaning, place }: { color: WireColor; meaning: WireMeaning; place: WirePlace }) {
  switch (meaning.role) {
    case 'neutral':
      return 'the neutral';
    case 'ground':
      return place === 'cord' && color === 'green' ? 'the ground, unless the cord is green all over' : 'the ground';
    case 'either':
      return place === 'switch' ? 'hot if it is on a screw, else neutral' : 'hot in two-wire cable, else neutral';
    case 'positive':
      return 'positive';
    case 'negative':
      return 'negative';
    case 'high-leg':
      return (
        <>
          the high leg, <Val v={HIGH_LEG_VOLTS} unit="V" src={HIGH_LEG_CALC} format={{ fixed: 0 }} /> to ground
        </>
      );
    case 'hot':
      if (place === 'outlet' || place === 'switch')
        return (
          <>
            hot, <V v={HOT_VOLTS} src={NIOSH_DOMAIN} />
          </>
        );
      if (place === 'cord' || place === 'dc') return 'hot';
      if (meaning.phase)
        return (
          <>
            hot, phase {meaning.phase}, <V v={PLACE_VOLTS[place].ground} /> to ground
          </>
        );
      return (
        <>
          hot, <V v={PLACE_VOLTS[place].ground} /> to ground
        </>
      );
  }
}

/** Who fixes the color: the code, or custom. */
function Rule({ color, place, meaning }: { color: WireColor; place: WirePlace; meaning: WireMeaning }) {
  if (place === 'dc' && (meaning.role === 'positive' || meaning.role === 'negative' || meaning.role === 'hot')) {
    return (
      <p data-src={PHASE_RULE_DOMAIN}>
        <strong>The code fixes it.</strong> On dc branch circuits over <Val v={DC_POLARITY.overVolts} unit="V" src={PHASE_RULE_DOMAIN} />, wires of{' '}
        <span className="whitespace-nowrap">{DC_POLARITY.maxAwg} AWG</span> or smaller are red for positive and black for negative, or say so by a red or black stripe or in print (
        {DC_POLARITY.ref}).
      </p>
    );
  }
  switch (meaning.role) {
    case 'high-leg':
      return (
        <p data-src={HIGH_LEG_DOMAIN}>
          <strong>The code asks for orange</strong> or a mark that does the same wherever this wire is connected ({HIGH_LEG.ref}). The 2026 edition wants orange itself.
        </p>
      );
    case 'ground':
      if (place === 'cord' && color === 'green')
        return (
          <p data-src={CORD_RULE_DOMAIN}>
            <strong>The code fixes it, with one way out.</strong> In a cord, green is for the ground. Only a two-wire cord whose insulation is its jacket may be green and have no ground (400.23).
          </p>
        );
      return place === 'cord' && color !== 'bare' ? (
        <p data-src={CORD_RULE_DOMAIN}>
          <strong>The code fixes it.</strong> In a cord, green with yellow stripes is for the ground and nothing else (400.23).
        </p>
      ) : (
        <p data-src={CODE}>
          <strong>The code fixes it.</strong> A ground is bare, green, or green with yellow stripes, and in power wiring a wire so colored may never be a hot or a neutral (250.119(A)).
        </p>
      );
    case 'neutral':
      if (place === 'cord') {
        return color === 'blue' ? (
          <p data-src={CORD_RULE_DOMAIN}>
            <strong>The code allows it, in cords only.</strong> Light blue may mark the neutral in the cord of an appliance (400.22(C)).
          </p>
        ) : (
          <p data-src={CORD_RULE_DOMAIN}>
            <strong>The code fixes it.</strong> One wire of a cord is marked as the neutral, as a rule by white or gray insulation (400.22).
          </p>
        );
      }
      return (
        <p data-src={CODE}>
          <strong>The code fixes it.</strong> A neutral of <span className="whitespace-nowrap">{COLORED_THROUGH} AWG</span> or smaller is white or gray all along, or carries {NEUTRAL_STRIPES} white or
          gray stripes (200.6(A)). From <span className="whitespace-nowrap">{MARKED_AT_ENDS} AWG</span> up, white or gray tape at its ends will do.
        </p>
      );
    case 'either':
      return (
        <p data-src={CODE}>
          <strong>The code fixes it, with one way out.</strong> White is for the neutral. In a cable it may be hot once it is re-marked for good, with tape or paint in any color but white, gray or green
          (200.7(C)(1)).
        </p>
      );
    default:
      if (place === 'cord')
        return (
          <p data-src={CORD_RULE_DOMAIN}>
            <strong>Custom, not code.</strong> The code marks the neutral and the ground of a cord and leaves the hot wire its color (400.22, 400.23). Where both wires look the same, the side with
            ridges, a groove or a stripe is the neutral.
          </p>
        );
      return (
        <p data-src={CODE}>
          <strong>Custom, not code.</strong> The NEC keeps white and gray for the neutral and green for the ground (200.7, 250.119). Every other color may be hot, and the code doesn&apos;t say which is
          which.
        </p>
      );
  }
}

/** What the color does in this place, and what to watch for. */
function Here({ color, place, meaning }: { color: WireColor; place: WirePlace; meaning: WireMeaning }) {
  if (meaning.role === 'ground') {
    if (place === 'cord' && color === 'bare')
      return (
        <p data-src={CORD_RULE_DOMAIN}>
          <strong>Unusual in a cord.</strong> The ground there wears green, or green with yellow stripes (400.23).
        </p>
      );
    if (place === 'cord' && color === 'green')
      return (
        <p data-src={CORD_RULE_DOMAIN}>
          <strong>Green all over? Then it is no ground.</strong> A two-wire cord has none, and both its wires carry current. Treat the green wires of a light string as hot too.
        </p>
      );
    return (
      <p data-src={SWITCH_DOMAIN}>
        <strong>It goes to the green screw.</strong> In cable the ground is bare; in conduit and on devices it is usually green.
      </p>
    );
  }
  switch (place) {
    case 'outlet':
      if (color === 'black')
        return (
          <p data-src={SWITCH_DOMAIN}>
            <strong>It goes to the brass screw.</strong> White goes to the silver one, bare or green to the green one.
          </p>
        );
      if (color === 'red')
        return (
          <p data-src={NM_DOMAIN}>
            <strong>The second hot wire</strong> of a cable with three insulated wires: black, red and white.
          </p>
        );
      if (color === 'white')
        return (
          <p data-src={SWITCH_DOMAIN}>
            <strong>It goes to the silver screw.</strong> It carries the current back, so treat it as live while the breaker is on. A white wire joined to a black one is hot: it feeds a switch.
          </p>
        );
      if (color === 'gray') return <OldGray />;
      return <NotInCable color={color} />;
    case 'switch':
      if (color === 'black')
        return (
          <p data-src={SWITCH_DOMAIN}>
            <strong>The feed, or the wire on to the light.</strong> A plain switch has one of each, and both are usually black.
          </p>
        );
      if (color === 'red')
        return (
          <p data-src={SWITCH_DOMAIN}>
            <strong>Two switches for one light?</strong> Then black and red are the travelers between them. Where the feed comes to the light first, the travelers are red and white.
          </p>
        );
      if (color === 'white')
        return (
          <p data-src={CODE}>
            <strong>On a screw it is hot:</strong> the feed to a single switch or a traveler between two, and the code wants it taped. Joined to other white wires in the back of the box, it is the
            neutral.
          </p>
        );
      if (color === 'gray') return <OldGray />;
      if (color === 'purple')
        return (
          <p data-src={OWNERS_DOMAIN}>
            <strong>Often a switch wire.</strong> Some owners give switch legs and travelers a color of their own. The Department of Veterans Affairs suggests pink and purple.
          </p>
        );
      return <NotInCable color={color} />;
    case 'v240':
      if (color === 'black')
        return (
          <p data-src={VOLTS}>
            <strong>One of two hot wires.</strong> Each has <V v={PLACE_VOLTS.v240.ground} /> to ground and <V v={PLACE_VOLTS.v240.line} /> to the other.
          </p>
        );
      if (color === 'red')
        return (
          <p data-src={NM_DOMAIN}>
            <strong>The second hot wire</strong> beside black, in cable that also has a white neutral.
          </p>
        );
      if (color === 'white')
        return (
          <p data-src={NM_DOMAIN}>
            <strong>Look at the rest of the cable.</strong> With black and white only, both are hot, even if nobody has taped the white one. With black, red and white, white is the neutral.
          </p>
        );
      if (color === 'gray') return <OldGray />;
      return <NotInCable color={color} />;
    case 'y208':
    case 'y480':
      if (meaning.belongsTo) return <OtherSystem place={place} />;
      if (color === 'gray')
        return place === 'y480' ? (
          <p data-src={OWNERS_DOMAIN}>
            <strong>Gray here, white on 120/208 V:</strong> that is how Chicago, Tucson and the VA keep the two neutrals of a building apart.
          </p>
        ) : (
          <p data-src={OWNERS_DOMAIN}>
            <strong>Check the voltage.</strong> Where a building has two systems, gray is as a rule the neutral of 277/480 V and white that of 120/208 V.
          </p>
        );
      if (color === 'white')
        return place === 'y480' ? (
          <p data-src={OWNERS_DOMAIN}>
            <strong>Look for a stripe.</strong> The military&apos;s buildings give this neutral a colored stripe, so it isn&apos;t taken for the one at 120/208 V.
          </p>
        ) : (
          <p data-src={OWNERS_DOMAIN}>
            <strong>The neutral of the lower voltage.</strong> A 277/480 V system in the same building usually has a gray one.
          </p>
        );
      if (color === 'purple') return <AnyPhase />;
      return place === 'y208' ? (
        <p data-src={OWNERS_DOMAIN}>
          <strong>Black, red, blue for phases A, B, C.</strong> Chicago, Tucson and San Francisco have written these three colors into their codes. The voltage between two of them is{' '}
          <V v={PLACE_VOLTS.y208.line} />.
        </p>
      ) : (
        <p data-src={OWNERS_DOMAIN}>
          <strong>Brown, orange, yellow for phases A, B, C.</strong> Some turn the first two around: at the University of Maryland, orange is A. The voltage between two of them is{' '}
          <V v={PLACE_VOLTS.y480.line} />.
        </p>
      );
    case 'delta':
      if (color === 'orange')
        return (
          <p data-src={HIGH_LEG_DOMAIN}>
            <strong>Never put a 120 V load on it.</strong> The other two hot wires have <V v={PLACE_VOLTS.delta.ground} /> to ground, this one far more. In panels it is phase {HIGH_LEG.phase} (
            {HIGH_LEG.phaseRef}).
          </p>
        );
      if (color === 'purple')
        return (
          <p data-src={OWNERS_DOMAIN}>
            <strong>In San Francisco.</strong> The city&apos;s code has the high leg marked purple. Elsewhere it is orange.
          </p>
        );
      if (color === 'white' || color === 'gray')
        return (
          <p data-src={VOLTS}>
            <strong>The neutral of two wires only.</strong> The black and the red one have <V v={PLACE_VOLTS.delta.ground} /> to it, the orange one doesn&apos;t.
          </p>
        );
      if (meaning.belongsTo) return <OtherSystem place="y208" />;
      return meaning.phase ? (
        <p data-src={OWNERS_DOMAIN}>
          <strong>Black, orange, red</strong> is the order Tucson&apos;s code gives for a delta system, with the high leg in the middle.
        </p>
      ) : (
        <AnyPhase />
      );
    case 'cord':
      if (color === 'black')
        return (
          <p data-src={NIOSH_DOMAIN}>
            <strong>The hot wire of an American cord,</strong> beside white and green.
          </p>
        );
      if (color === 'brown')
        return (
          <p data-src={CORD_COLOR_DOMAIN}>
            <strong>The live wire of an imported appliance.</strong> Its cord has the colors used abroad: brown live, blue neutral, green and yellow ground.
          </p>
        );
      if (color === 'blue')
        return (
          <p data-src={CORD_COLOR_DOMAIN}>
            <strong>Only in a cord.</strong> Beside brown, blue is the neutral of an imported appliance. In a panel the same color is a hot wire.
          </p>
        );
      if (color === 'white' || color === 'gray')
        return (
          <p data-src={CORD_RULE_DOMAIN}>
            <strong>On a flat lamp cord, feel for it.</strong> The side with ridges, a groove or a white stripe is the neutral (400.22(F)).
          </p>
        );
      return (
        <p data-src={CORD_RULE_DOMAIN}>
          <strong>Hot, by elimination.</strong> The neutral is white, gray or light blue and the ground green (400.22, 400.23), so any other color is a hot wire.
        </p>
      );
    case 'dc':
      if (color === 'white' || color === 'gray')
        return (
          <p data-src={CODE}>
            <strong>The grounded side.</strong> Where one pole of a dc system is grounded, that wire is marked white or gray like any neutral.
          </p>
        );
      if (color === 'red' || color === 'black')
        return (
          <p data-src={CODE}>
            <strong>Only on dc.</strong> House current has no plus or minus: there black and red are both hot wires.
          </p>
        );
      return (
        <p data-src={PHASE_RULE_DOMAIN}>
          <strong>Read its print.</strong> A dc wire of another color says + or POSITIVE, − or NEGATIVE, or carries a red or a black stripe.
        </p>
      );
  }
}

const OldGray = () => (
  <p data-src={CODE}>
    <strong>Careful in old work.</strong> A note in 200.7 warns that gray may once have been used for a hot wire.
  </p>
);

const NotInCable = ({ color }: { color: WireColor }) => (
  <p data-src={NM_DOMAIN}>
    <strong>{color === 'blue' ? 'Rare in house cable.' : 'Not a color of house cable.'}</strong>{' '}
    {color === 'blue'
      ? 'Only cable with four insulated wires has a blue one, after black and red. Otherwise it was pulled through conduit.'
      : 'Its wires are black, red and white, so this one was pulled through conduit or belongs to a device.'}
  </p>
);

const OtherSystem = ({ place }: { place: 'y208' | 'y480' }) =>
  place === 'y208' ? (
    <p data-src={OWNERS_DOMAIN}>
      <strong>By custom a color of 277/480 V.</strong> Expect the higher voltage until a meter says otherwise, and look for the color legend on the panel.
    </p>
  ) : (
    <p data-src={OWNERS_DOMAIN}>
      <strong>By custom a color of 120/208 V, but don&apos;t count on it.</strong> The University of Michigan&apos;s hospitals use red, blue and black at 277/480 V.
    </p>
  );

const AnyPhase = () => (
  <p data-src={PHASE_RULE_DOMAIN}>
    <strong>No phase by custom.</strong> Where a building has more than one voltage system, its panels have to say which color stands for what (210.5(C)(1)).
  </p>
);
