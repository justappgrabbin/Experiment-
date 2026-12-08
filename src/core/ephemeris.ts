import * as Astronomy from 'astronomy-engine';
import {
  BASE_LABELS,
  CENTER_IDS,
  CENTERS,
  CHANNELS,
  COLOR_LABELS,
  DEGREES_PER_BASE,
  DEGREES_PER_COLOR,
  DEGREES_PER_GATE,
  DEGREES_PER_LINE,
  DEGREES_PER_TONE,
  HEXAGRAMS,
  RAVE_MANDALA_WHEEL_ORDER,
  RAVE_WHEEL_START_DEGREE,
  TONE_LABELS,
  TZOLKIN_DAY_SIGNS,
  TZOLKIN_TONE_NAMES,
} from './blackBookData.ts';
import {
  BirthChartConfiguration,
  BirthDataInput,
  CenterDefinitionState,
  CenterId,
  ChannelDefinition,
  ChartLayerSnapshot,
  ChartSystem,
  PlanetaryActivation,
  PlanetName,
  SubstructureAddress,
  SymbolicSystem,
  TzolkInCoordinate,
} from './types.ts';

function normalizeDeg(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

function julianDay(date: Date): number {
  return date.getTime() / 86400000 + 2440587.5;
}

/**
 * Fagan-Bradley Ayanamsa (J2000 = 24° 44' 11.72" = 24.7365889°, precession 50.290966"/yr).
 */
export function computeFaganBradleyAyanamsa(date: Date): number {
  const jd = julianDay(date);
  const yearsSinceJ2000 = (jd - 2451545.0) / 365.25;
  return normalizeDeg(24.7365889 + (50.290966 / 3600) * yearsSinceJ2000);
}

/**
 * Mean and True (Osculating) Lunar North Node via Meeus Astronomical Algorithms (Ch. 47).
 * True Node incorporates principal periodic lunar perturbation terms so Draconic Mean and Draconic True
 * exhibit genuine astronomical separation (~0° to 1.8°).
 */
export function computeLunarNodes(date: Date): { meanNodeDeg: number; trueNodeDeg: number } {
  const jd = julianDay(date);
  const T = (jd - 2451545.0) / 36525.0;
  const T2 = T * T;
  const T3 = T2 * T;
  const T4 = T3 * T;

  // Mean longitude of ascending node (degrees)
  const omegaMean = normalizeDeg(
    125.0445479 - 1934.1362891 * T + 0.0020754 * T2 + T3 / 467441 - T4 / 60616000
  );

  // Mean elongation of Moon (D), Sun's mean anomaly (M), Moon's mean anomaly (M'), Moon's argument of latitude (F)
  const rad = Math.PI / 180;
  const D = normalizeDeg(297.8501921 + 445267.1114034 * T - 0.0018819 * T2) * rad;
  const M = normalizeDeg(357.5291092 + 35999.0502909 * T - 0.0001536 * T2) * rad;
  const Mp = normalizeDeg(134.9633964 + 477198.8675055 * T + 0.0087414 * T2) * rad;
  const F = normalizeDeg(93.272095 + 483202.0175233 * T - 0.0036539 * T2) * rad;

  // Principal osculating node perturbation terms (degrees)
  const deltaNode =
    -1.4979 * Math.sin(2 * (D - F)) -
    0.15 * Math.sin(M) -
    0.1226 * Math.sin(2 * D) +
    0.1176 * Math.sin(2 * F) -
    0.0801 * Math.sin(2 * (Mp - F));

  const omegaTrue = normalizeDeg(omegaMean + deltaNode);
  return { meanNodeDeg: omegaMean, trueNodeDeg: omegaTrue };
}

/**
 * Computes geocentric apparent tropical ecliptic longitude for a body using astronomy-engine.
 */
function computeBodyTropicalLongitude(body: Astronomy.Body, date: Date): number {
  const time = Astronomy.MakeTime(date);
  if (body === Astronomy.Body.Sun) {
    return normalizeDeg(Astronomy.SunPosition(time).elon);
  }
  const vec = Astronomy.GeoVector(body, time, true);
  const ecl = Astronomy.Ecliptic(vec);
  return normalizeDeg(ecl.elon);
}

/**
 * Exact Design Timestamp calculation (Open Human Design / Black Book rule):
 * Find the exact UTC moment ~88 days before birth when Tropical Sun longitude = (birthSunLon - 88.0°) mod 360°.
 */
export function computeDesignDate(birthDate: Date): Date {
  const birthSunLon = computeBodyTropicalLongitude(Astronomy.Body.Sun, birthDate);
  const targetSunLon = normalizeDeg(birthSunLon - 88.0);

  // Initial estimate: ~88.5 days prior
  let estimateMs = birthDate.getTime() - 88.5 * 86400000;

  for (let iter = 0; iter < 16; iter++) {
    const currLon = computeBodyTropicalLongitude(Astronomy.Body.Sun, new Date(estimateMs));
    let diff = targetSunLon - currLon;
    if (diff > 180) diff -= 360;
    if (diff < -180) diff += 360;
    if (Math.abs(diff) < 1e-6) break;
    // Mean solar motion ~0.985647 deg/day
    estimateMs += (diff / 0.985647) * 86400000;
  }

  return new Date(estimateMs);
}

/**
 * Computes all 13 Human Design planetary tropical longitudes for a given UTC Date.
 */
export function computeTropicalPlanets(
  date: Date,
  nodeMode: 'MEAN' | 'TRUE' = 'TRUE'
): Record<PlanetName, number> {
  const sun = computeBodyTropicalLongitude(Astronomy.Body.Sun, date);
  const earth = normalizeDeg(sun + 180);
  const moon = computeBodyTropicalLongitude(Astronomy.Body.Moon, date);
  const nodes = computeLunarNodes(date);
  const northNode = nodeMode === 'MEAN' ? nodes.meanNodeDeg : nodes.trueNodeDeg;
  const southNode = normalizeDeg(northNode + 180);

  return {
    Sun: sun,
    Earth: earth,
    Moon: moon,
    NorthNode: northNode,
    SouthNode: southNode,
    Mercury: computeBodyTropicalLongitude(Astronomy.Body.Mercury, date),
    Venus: computeBodyTropicalLongitude(Astronomy.Body.Venus, date),
    Mars: computeBodyTropicalLongitude(Astronomy.Body.Mars, date),
    Jupiter: computeBodyTropicalLongitude(Astronomy.Body.Jupiter, date),
    Saturn: computeBodyTropicalLongitude(Astronomy.Body.Saturn, date),
    Uranus: computeBodyTropicalLongitude(Astronomy.Body.Uranus, date),
    Neptune: computeBodyTropicalLongitude(Astronomy.Body.Neptune, date),
    Pluto: computeBodyTropicalLongitude(Astronomy.Body.Pluto, date),
  };
}

/**
 * Maps an ecliptic longitude (0..360°) into the Black Book fractal address:
 * Gate -> Line -> Color -> Tone -> Base -> Nuclear Hexagram.
 */
export function longitudeToSubstructure(longitudeDeg: number): SubstructureAddress {
  const lon = normalizeDeg(longitudeDeg);
  const wheelAngle = normalizeDeg(lon - RAVE_WHEEL_START_DEGREE);

  const gateIdx = Math.min(63, Math.floor(wheelAngle / DEGREES_PER_GATE));
  const gate = RAVE_MANDALA_WHEEL_ORDER[gateIdx];
  const withinGate = wheelAngle - gateIdx * DEGREES_PER_GATE;

  const lineIdx = Math.min(5, Math.floor(withinGate / DEGREES_PER_LINE));
  const line = lineIdx + 1;
  const withinLine = withinGate - lineIdx * DEGREES_PER_LINE;

  const colorIdx = Math.min(5, Math.floor(withinLine / DEGREES_PER_COLOR));
  const color = colorIdx + 1;
  const withinColor = withinLine - colorIdx * DEGREES_PER_COLOR;

  const toneIdx = Math.min(5, Math.floor(withinColor / DEGREES_PER_TONE));
  const tone = toneIdx + 1;
  const withinTone = withinColor - toneIdx * DEGREES_PER_TONE;

  const baseIdx = Math.min(4, Math.floor(withinTone / DEGREES_PER_BASE));
  const base = baseIdx + 1;

  const hex = HEXAGRAMS[gate];
  return {
    gate,
    line,
    color,
    colorLabel: COLOR_LABELS[color].motivation,
    tone,
    toneLabel: TONE_LABELS[tone].label,
    variableOrientation: TONE_LABELS[tone].orientation,
    base,
    baseLabel: BASE_LABELS[base],
    nuclearGate: hex.nuclearGate,
    nuclearAttractor: hex.nuclearAttractor,
    longitude: Number(lon.toFixed(4)),
  };
}

/**
 * Projects an ecliptic angle onto the 260-Kin Tzolk'in harmonic matrix (13 Tones x 20 Day Signs).
 */
export function longitudeToTzolkIn(longitudeDeg: number, referenceSunDeg: number): TzolkInCoordinate {
  // Phase relative to Tropical Personality Sun anchor, quantized into 260 harmonic steps
  const phase = normalizeDeg(longitudeDeg - referenceSunDeg) / 360;
  const kin = Math.min(260, Math.floor(phase * 260) + 1);
  const tone = ((kin - 1) % 13) + 1;
  const daySignIndex = (kin - 1) % 20;
  return {
    kin,
    tone,
    toneName: TZOLKIN_TONE_NAMES[tone - 1],
    daySignIndex,
    daySignName: TZOLKIN_DAY_SIGNS[daySignIndex],
    harmonicPhase: Number(phase.toFixed(4)),
  };
}

const PLANET_ORDER: PlanetName[] = [
  'Sun',
  'Earth',
  'Moon',
  'NorthNode',
  'SouthNode',
  'Mercury',
  'Venus',
  'Mars',
  'Jupiter',
  'Saturn',
  'Uranus',
  'Neptune',
  'Pluto',
];

function evaluateBodyGraphFromGates(activeGateSet: Set<number>): {
  definedChannels: ChannelDefinition[];
  definedCenters: Set<CenterId>;
  centerStates: Record<CenterId, CenterDefinitionState>;
  definitionType: BirthChartConfiguration['definitionType'];
  humanDesignType: BirthChartConfiguration['humanDesignType'];
  authority: BirthChartConfiguration['authority'];
} {
  const definedChannels = CHANNELS.filter(
    (ch) => activeGateSet.has(ch.gateA) && activeGateSet.has(ch.gateB)
  );

  const definedCenters = new Set<CenterId>();
  const adjacency: Record<CenterId, Set<CenterId>> = {
    HEAD: new Set(),
    AJNA: new Set(),
    THROAT: new Set(),
    G: new Set(),
    EGO: new Set(),
    SPLEEN: new Set(),
    SACRAL: new Set(),
    SOLAR_PLEXUS: new Set(),
    ROOT: new Set(),
  };

  for (const ch of definedChannels) {
    definedCenters.add(ch.centerA);
    definedCenters.add(ch.centerB);
    adjacency[ch.centerA].add(ch.centerB);
    adjacency[ch.centerB].add(ch.centerA);
  }

  const centerStates = {} as Record<CenterId, CenterDefinitionState>;
  for (const cid of CENTER_IDS) {
    if (definedCenters.has(cid)) {
      centerStates[cid] = 'DEFINED';
    } else {
      const hasAnyGate = CENTERS[cid].gates.some((g) => activeGateSet.has(g));
      centerStates[cid] = hasAnyGate ? 'UNDEFINED' : 'OPEN';
    }
  }

  // Connected components among defined centers -> Single / Split / Triple / Quadruple Split
  const visited = new Set<CenterId>();
  let components = 0;
  for (const cid of definedCenters) {
    if (!visited.has(cid)) {
      components++;
      const queue: CenterId[] = [cid];
      visited.add(cid);
      while (queue.length > 0) {
        const cur = queue.shift()!;
        for (const nxt of adjacency[cur]) {
          if (!visited.has(nxt)) {
            visited.add(nxt);
            queue.push(nxt);
          }
        }
      }
    }
  }

  const definitionType: BirthChartConfiguration['definitionType'] =
    components === 0
      ? 'None'
      : components === 1
      ? 'Single'
      : components === 2
      ? 'Split'
      : components === 3
      ? 'Triple Split'
      : 'Quadruple Split';

  // BFS from any Motor center (SACRAL, SOLAR_PLEXUS, EGO, ROOT) to THROAT
  const motorCenters: CenterId[] = ['SACRAL', 'SOLAR_PLEXUS', 'EGO', 'ROOT'];
  let motorConnectedToThroat = false;
  if (definedCenters.has('THROAT')) {
    const q: CenterId[] = ['THROAT'];
    const seen = new Set<CenterId>(['THROAT']);
    while (q.length > 0) {
      const curr = q.shift()!;
      if (motorCenters.includes(curr)) {
        motorConnectedToThroat = true;
        break;
      }
      for (const nxt of adjacency[curr]) {
        if (!seen.has(nxt)) {
          seen.add(nxt);
          q.push(nxt);
        }
      }
    }
  }

  // Canonical Black Book Type determination
  let humanDesignType: BirthChartConfiguration['humanDesignType'];
  if (definedCenters.size === 0) {
    humanDesignType = 'Reflector';
  } else if (definedCenters.has('SACRAL')) {
    humanDesignType = motorConnectedToThroat ? 'Manifesting Generator' : 'Generator';
  } else if (motorConnectedToThroat) {
    humanDesignType = 'Manifestor';
  } else {
    humanDesignType = 'Projector';
  }

  // Canonical Black Book Inner Authority hierarchy
  let authority: BirthChartConfiguration['authority'];
  if (definedCenters.has('SOLAR_PLEXUS')) authority = 'Emotional';
  else if (definedCenters.has('SACRAL')) authority = 'Sacral';
  else if (definedCenters.has('SPLEEN')) authority = 'Splenic';
  else if (definedCenters.has('EGO')) authority = 'Ego';
  else if (definedCenters.has('G')) authority = 'Self-Projected';
  else if (definedCenters.size > 0) authority = 'Mental';
  else authority = 'Lunar';

  return {
    definedChannels,
    definedCenters,
    centerStates,
    definitionType,
    humanDesignType,
    authority,
  };
}

function buildChartLayer(
  system: ChartSystem,
  label: string,
  symbolicSystem: SymbolicSystem,
  offsetDeg: number,
  personalityPlanets: Record<PlanetName, number>,
  designPlanets: Record<PlanetName, number>,
  tropicalPersonalitySunDeg: number
): ChartLayerSnapshot {
  const activations: PlanetaryActivation[] = [];
  const activeGateSet = new Set<number>();

  for (const aspect of ['PERSONALITY', 'DESIGN'] as const) {
    const planets = aspect === 'PERSONALITY' ? personalityPlanets : designPlanets;
    for (const planet of PLANET_ORDER) {
      const shiftedLon = normalizeDeg(planets[planet] - offsetDeg);
      const address = longitudeToSubstructure(shiftedLon);
      const hex = HEXAGRAMS[address.gate];
      activeGateSet.add(address.gate);
      activations.push({
        planet,
        aspect,
        address,
        fuXiIndex: hex.fuXiIndex,
        mawangduiIndex: hex.mawangduiIndex,
        kingWenPair: hex.kingWenPair,
        tzolkIn: longitudeToTzolkIn(shiftedLon, tropicalPersonalitySunDeg),
      });
    }
  }

  const evaluated = evaluateBodyGraphFromGates(activeGateSet);
  const definedChannelIds = evaluated.definedChannels.map((c) => c.id);
  const completedGateSet = new Set<number>();
  for (const ch of evaluated.definedChannels) {
    completedGateSet.add(ch.gateA);
    completedGateSet.add(ch.gateB);
  }
  const hangingGates = Array.from(activeGateSet)
    .filter((g) => !completedGateSet.has(g))
    .sort((a, b) => a - b);

  // Dominant nuclear hexagrams across this chart layer
  const nuclearCounts = new Map<number, number>();
  for (const act of activations) {
    const weight = act.planet === 'Sun' || act.planet === 'Earth' ? 2.5 : 1.0;
    nuclearCounts.set(act.address.nuclearGate, (nuclearCounts.get(act.address.nuclearGate) ?? 0) + weight);
  }
  const dominantNuclearGates = Array.from(nuclearCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([g]) => g);

  const pSun = activations.find((a) => a.aspect === 'PERSONALITY' && a.planet === 'Sun')!;
  const dSun = activations.find((a) => a.aspect === 'DESIGN' && a.planet === 'Sun')!;

  return {
    system,
    label,
    symbolicSystem,
    offsetDegrees: Number(offsetDeg.toFixed(4)),
    personalitySunGate: pSun.address.gate,
    designSunGate: dSun.address.gate,
    activations,
    activeGates: Array.from(activeGateSet).sort((a, b) => a - b),
    definedChannels: definedChannelIds,
    definedCenters: Array.from(evaluated.definedCenters),
    hangingGates,
    dominantNuclearGates,
  };
}

/**
 * Constructs a complete four-chart computational configuration from a single birth timestamp,
 * anchored by the Tropical Personality Sun.
 */
export function computeBirthChartConfiguration(input: BirthDataInput): BirthChartConfiguration {
  const birthDate = new Date(input.birthUtcIso);
  if (Number.isNaN(birthDate.getTime())) {
    throw new Error(`Invalid UTC birth timestamp: ${input.birthUtcIso}`);
  }

  const designDate = computeDesignDate(birthDate);

  const pTropical = computeTropicalPlanets(birthDate, 'TRUE');
  const dTropical = computeTropicalPlanets(designDate, 'TRUE');
  const pMean = computeTropicalPlanets(birthDate, 'MEAN');
  const dMean = computeTropicalPlanets(designDate, 'MEAN');

  const tropicalPersonalitySunLongitude = pTropical.Sun;
  const faganBradleyAyanamsaDeg = computeFaganBradleyAyanamsa(birthDate);
  const birthNodes = computeLunarNodes(birthDate);

  const tropicalLayer = buildChartLayer(
    'TROPICAL_FUXI',
    'Tropical (Primary Reference)',
    'Fu Xi',
    0,
    pTropical,
    dTropical,
    tropicalPersonalitySunLongitude
  );

  const faganLayer = buildChartLayer(
    'SIDEREAL_FAGAN_MAWANGDUI',
    'Sidereal Fagan-Bradley',
    'Mawangdui',
    faganBradleyAyanamsaDeg,
    pTropical,
    dTropical,
    tropicalPersonalitySunLongitude
  );

  const draconicMeanLayer = buildChartLayer(
    'DRACONIC_MEAN_KINGWEN',
    'Draconic Mean Node',
    'King Wen',
    birthNodes.meanNodeDeg,
    pMean,
    dMean,
    tropicalPersonalitySunLongitude
  );

  const draconicTrueLayer = buildChartLayer(
    'DRACONIC_TRUE_TZOLKIN',
    'Draconic True Node',
    'Tzolk\'in',
    birthNodes.trueNodeDeg,
    pTropical,
    dTropical,
    tropicalPersonalitySunLongitude
  );

  // Primary BodyGraph mechanics anchored on Tropical chart (per prompt: Tropical Personality Sun reference)
  const pGates = new Set<number>();
  const dGates = new Set<number>();
  for (const a of tropicalLayer.activations) {
    if (a.aspect === 'PERSONALITY') pGates.add(a.address.gate);
    else dGates.add(a.address.gate);
  }
  const unionGates = new Set<number>([...pGates, ...dGates]);
  const evaluated = evaluateBodyGraphFromGates(unionGates);

  const pSunAct = tropicalLayer.activations.find((a) => a.aspect === 'PERSONALITY' && a.planet === 'Sun')!;
  const dSunAct = tropicalLayer.activations.find((a) => a.aspect === 'DESIGN' && a.planet === 'Sun')!;
  const profile = `${pSunAct.address.line}/${dSunAct.address.line}`;

  // Hanging gates with their harmonic electromagnetic attraction targets
  const hangingGates: BirthChartConfiguration['hangingGates'] = [];
  for (const ch of CHANNELS) {
    const hasA = unionGates.has(ch.gateA);
    const hasB = unionGates.has(ch.gateB);
    if (hasA && !hasB) {
      const aspect =
        pGates.has(ch.gateA) && dGates.has(ch.gateA)
          ? 'BOTH'
          : pGates.has(ch.gateA)
          ? 'PERSONALITY'
          : 'DESIGN';
      hangingGates.push({ gate: ch.gateA, partnerGate: ch.gateB, channelId: ch.id, aspect });
    } else if (hasB && !hasA) {
      const aspect =
        pGates.has(ch.gateB) && dGates.has(ch.gateB)
          ? 'BOTH'
          : pGates.has(ch.gateB)
          ? 'PERSONALITY'
          : 'DESIGN';
      hangingGates.push({ gate: ch.gateB, partnerGate: ch.gateA, channelId: ch.id, aspect });
    }
  }

  return {
    id: input.id ?? `cfg-${Date.now().toString(36)}`,
    name: input.name,
    birthUtcIso: birthDate.toISOString(),
    designUtcIso: designDate.toISOString(),
    latitude: input.latitude,
    longitude: input.longitude,
    notes: input.notes ?? '',
    tropicalPersonalitySunLongitude: Number(tropicalPersonalitySunLongitude.toFixed(4)),
    faganBradleyAyanamsaDeg: Number(faganBradleyAyanamsaDeg.toFixed(4)),
    meanNorthNodeDeg: Number(birthNodes.meanNodeDeg.toFixed(4)),
    trueNorthNodeDeg: Number(birthNodes.trueNodeDeg.toFixed(4)),
    humanDesignType: evaluated.humanDesignType,
    authority: evaluated.authority,
    profile,
    definitionType: evaluated.definitionType,
    centerStates: evaluated.centerStates,
    activeChannels: evaluated.definedChannels,
    hangingGates,
    charts: {
      TROPICAL_FUXI: tropicalLayer,
      SIDEREAL_FAGAN_MAWANGDUI: faganLayer,
      DRACONIC_MEAN_KINGWEN: draconicMeanLayer,
      DRACONIC_TRUE_TZOLKIN: draconicTrueLayer,
    },
    createdAt: new Date().toISOString(),
  };
}

/**
 * Four canonical, structurally distinct birth-chart configurations (Deliverable #2).
 */
export const DEFAULT_BIRTH_INPUTS: BirthDataInput[] = [
  {
    id: 'cfg-alpha-1987',
    name: 'Config Alpha (1987 Epoch)',
    birthUtcIso: '1987-01-03T20:00:00.000Z',
    latitude: 38.9067,
    longitude: 1.4206,
    notes: 'Reference inception epoch (Ibiza, Jan 1987). Anchors baseline Tropical/Fagan/Draconic cross-field study.',
  },
  {
    id: 'cfg-beta-1994',
    name: 'Config Beta (Solstice 1994)',
    birthUtcIso: '1994-06-21T14:30:00.000Z',
    latitude: 51.5074,
    longitude: -0.1278,
    notes: 'Summer Solstice configuration contrasting center definition topology and solar phase.',
  },
  {
    id: 'cfg-gamma-2001',
    name: 'Config Gamma (Autumn 2001)',
    birthUtcIso: '2001-11-08T04:15:00.000Z',
    latitude: 35.6762,
    longitude: 139.6503,
    notes: 'High hanging-gate openness and distinct nuclear attractor distribution.',
  },
  {
    id: 'cfg-delta-1979',
    name: 'Config Delta (Equinox 1979)',
    birthUtcIso: '1979-03-19T09:45:00.000Z',
    latitude: 40.7128,
    longitude: -74.006,
    notes: 'Equinox-adjacent configuration contrasting motor-to-throat conductance and profile geometry.',
  },
];
