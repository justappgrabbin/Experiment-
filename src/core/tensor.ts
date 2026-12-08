import {
  BLACK_BOOK_PLANET_WEIGHTS,
  CENTER_IDS,
  CENTERS,
  CHANNELS,
  HEXAGRAMS,
  hammingDistanceHexagram,
} from './blackBookData.ts';
import {
  BirthChartConfiguration,
  CenterId,
  ChartSystem,
  FieldSummary,
  FourFieldTensorState,
  STTypeName,
  TensorConstraints,
  TensorFieldId,
} from './types.ts';

const ST_NAMES: STTypeName[] = ['FOLLOWS', 'CONTAINS', 'EXPRESSES', 'NEAR'];
export const FIELD_IDS: TensorFieldId[] = [
  'PERSONALITY_CRYSTAL',
  'DESIGN_CRYSTAL',
  'MAGNETIC_MONOPOLE',
  'NUCLEAR_ACTIVATION',
];

function createEmptyFieldMatrix(): number[][] {
  return [
    new Array<number>(64).fill(0),
    new Array<number>(64).fill(0),
    new Array<number>(64).fill(0),
    new Array<number>(64).fill(0),
  ];
}

function frobeniusNorm(mat: number[][]): number {
  let sumSq = 0;
  for (let s = 0; s < mat.length; s++) {
    for (let g = 0; g < mat[s].length; g++) {
      sumSq += mat[s][g] * mat[s][g];
    }
  }
  return Math.sqrt(sumSq);
}

function frobeniusDistance(a: number[][], b: number[][]): number {
  let sumSq = 0;
  for (let s = 0; s < 4; s++) {
    for (let g = 0; g < 64; g++) {
      const d = a[s][g] - b[s][g];
      sumSq += d * d;
    }
  }
  return Math.sqrt(sumSq);
}

function cosineCoupling(a: number[][], b: number[][]): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let s = 0; s < 4; s++) {
    for (let g = 0; g < 64; g++) {
      dot += a[s][g] * b[s][g];
      normA += a[s][g] * a[s][g];
      normB += b[s][g] * b[s][g];
    }
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom > 1e-8 ? dot / denom : 0;
}

/**
 * Derives the executable Four-Field Semantic Tensor directly from Human Design's Black Book
 * (JUT 5-dimensional interplay, Personality/Design Crystals, Magnetic Monopole G-Center driver,
 * 36 Channels, 9 Centers, Planetary Neutrino weights, and Nuclear Hexagram operator)
 * projected onto Mark Burgess's 4 SpaceTime STType axes [FOLLOWS, CONTAINS, EXPRESSES, NEAR].
 */
export function buildInitialFourFieldTensor(config: BirthChartConfiguration): FourFieldTensorState {
  const fields: Record<TensorFieldId, number[][]> = {
    PERSONALITY_CRYSTAL: createEmptyFieldMatrix(),
    DESIGN_CRYSTAL: createEmptyFieldMatrix(),
    MAGNETIC_MONOPOLE: createEmptyFieldMatrix(),
    NUCLEAR_ACTIVATION: createEmptyFieldMatrix(),
  };

  const lineProfiles: Record<TensorFieldId, number[]> = {
    PERSONALITY_CRYSTAL: [0, 0, 0, 0, 0, 0],
    DESIGN_CRYSTAL: [0, 0, 0, 0, 0, 0],
    MAGNETIC_MONOPOLE: [0, 0, 0, 0, 0, 0],
    NUCLEAR_ACTIVATION: [0, 0, 0, 0, 0, 0],
  };

  const trop = config.charts.TROPICAL_FUXI;
  const fagan = config.charts.SIDEREAL_FAGAN_MAWANGDUI;
  const dracMean = config.charts.DRACONIC_MEAN_KINGWEN;
  const dracTrue = config.charts.DRACONIC_TRUE_TZOLKIN;

  // Track PW vs DW gate activations for the Black Book JUT "5 of 5" vs "3 of 5" rule (pp. 122-123)
  const pwGateSet = new Set<number>();
  const dwGateSet = new Set<number>();
  for (const a of trop.activations) {
    if (a.aspect === 'PERSONALITY') pwGateSet.add(a.address.gate);
    else dwGateSet.add(a.address.gate);
  }

  let leftToneCount = 0;
  let rightToneCount = 0;

  // ---------------------------------------------------------------------------
  // FIELD 0: PERSONALITY CRYSTAL (Black / Conscious)
  // Governed by Tropical (Fu Xi binary) + Draconic Mean (King Wen narrative pairs).
  // JUT Dimensions: Evolution (Mind / FOLLOWS) & Space (Presence / EXPRESSES).
  // ---------------------------------------------------------------------------
  for (const act of trop.activations.filter((a) => a.aspect === 'PERSONALITY')) {
    const gIdx = act.address.gate - 1;
    const pW = BLACK_BOOK_PLANET_WEIGHTS[act.planet];
    const hasBothWheels = dwGateSet.has(act.address.gate);
    // Black Book JUT p. 122: "When 5 is a Song" (PW+DW = 1.0) vs "3 of 5" (PW-only = 0.72)
    const jutMultiplier = hasBothWheels ? 1.0 : 0.72;
    const colorMod = 0.85 + (act.address.color / 6) * 0.25;
    if (act.address.variableOrientation === 'LEFT') leftToneCount++;
    else rightToneCount++;

    // Project onto SST STTypes: Personality dominates FOLLOWS (0) & EXPRESSES (2)
    fields.PERSONALITY_CRYSTAL[0][gIdx] += pW.massFactor * pW.stBias[0] * jutMultiplier * 1.15;
    fields.PERSONALITY_CRYSTAL[1][gIdx] += pW.massFactor * pW.stBias[1] * jutMultiplier * 0.45;
    fields.PERSONALITY_CRYSTAL[2][gIdx] += pW.massFactor * pW.stBias[2] * jutMultiplier * 1.25 * colorMod;
    fields.PERSONALITY_CRYSTAL[3][gIdx] += pW.massFactor * pW.stBias[3] * jutMultiplier * 0.65;

    lineProfiles.PERSONALITY_CRYSTAL[act.address.line - 1] += pW.massFactor;
  }

  // Cross-chart King Wen (Draconic Mean) pair modulation on Personality Crystal
  for (const act of dracMean.activations.filter((a) => a.aspect === 'PERSONALITY')) {
    const gIdx = act.address.gate - 1;
    const pW = BLACK_BOOK_PLANET_WEIGHTS[act.planet];
    fields.PERSONALITY_CRYSTAL[0][gIdx] += pW.massFactor * 0.35; // Narrative developmental sequence
    fields.PERSONALITY_CRYSTAL[2][gIdx] += pW.massFactor * 0.28;
  }

  // ---------------------------------------------------------------------------
  // FIELD 1: DESIGN CRYSTAL (Red / Unconscious, 88° Solar Arc prior)
  // Governed by Tropical Design (88°) + Sidereal Fagan-Bradley (Mawangdui octets).
  // JUT Dimensions: Being (Body / Matter) & Design (Ego / Structure) -> CONTAINS (1).
  // ---------------------------------------------------------------------------
  for (const act of trop.activations.filter((a) => a.aspect === 'DESIGN')) {
    const gIdx = act.address.gate - 1;
    const pW = BLACK_BOOK_PLANET_WEIGHTS[act.planet];
    const hasBothWheels = pwGateSet.has(act.address.gate);
    const jutMultiplier = hasBothWheels ? 1.0 : 0.78;
    const baseAnchor = 0.8 + (act.address.base / 5) * 0.3; // 5-Base crystal physical anchoring
    if (act.address.variableOrientation === 'LEFT') leftToneCount++;
    else rightToneCount++;

    // Design Crystal dominates CONTAINS (1) & structural durability
    fields.DESIGN_CRYSTAL[0][gIdx] += pW.massFactor * pW.stBias[0] * jutMultiplier * 0.55;
    fields.DESIGN_CRYSTAL[1][gIdx] += pW.massFactor * pW.stBias[1] * jutMultiplier * 1.35 * baseAnchor;
    fields.DESIGN_CRYSTAL[2][gIdx] += pW.massFactor * pW.stBias[2] * jutMultiplier * 0.5;
    fields.DESIGN_CRYSTAL[3][gIdx] += pW.massFactor * pW.stBias[3] * jutMultiplier * 0.75;

    lineProfiles.DESIGN_CRYSTAL[act.address.line - 1] += pW.massFactor;
  }

  // Cross-chart Mawangdui (Sidereal Fagan) octet containment coupling on Design Crystal
  for (const act of fagan.activations.filter((a) => a.aspect === 'DESIGN')) {
    const gIdx = act.address.gate - 1;
    const pW = BLACK_BOOK_PLANET_WEIGHTS[act.planet];
    const octet = HEXAGRAMS[act.address.gate].mawangduiOctet;
    fields.DESIGN_CRYSTAL[1][gIdx] += pW.massFactor * 0.42;
    // Slight structural coupling to same Mawangdui upper-trigram octet members
    for (let other = 1; other <= 64; other++) {
      if (other !== act.address.gate && HEXAGRAMS[other].mawangduiOctet === octet) {
        fields.DESIGN_CRYSTAL[1][other - 1] += pW.massFactor * 0.04;
      }
    }
  }

  // ---------------------------------------------------------------------------
  // FIELD 2: MAGNETIC MONOPOLE (G-Center Driver & 36-Channel Electromagnetic Coupling)
  // Governed by Black Book Monopole mechanics (only attracts, holds P & D together,
  // pulls along SpaceTime geometry) + Draconic True (Tzolk'in 13x20 harmonic phase).
  // Dominates NEAR (3) electromagnetic attraction & channel geodesic conductance.
  // ---------------------------------------------------------------------------
  const channelConductance: Record<string, number> = {};
  const activeChannelSet = new Set(config.activeChannels.map((c) => c.id));
  const hangingMap = new Map<number, number[]>();
  for (const h of config.hangingGates) {
    const arr = hangingMap.get(h.gate) ?? [];
    arr.push(h.partnerGate);
    hangingMap.set(h.gate, arr);
  }

  // G-Center baseline Monopole anchor (Black Book p. 9: "Located in the G Center")
  for (const gGate of CENTERS.G.gates) {
    const active = pwGateSet.has(gGate) || dwGateSet.has(gGate);
    fields.MAGNETIC_MONOPOLE[3][gGate - 1] += active ? 0.9 : 0.25;
    fields.MAGNETIC_MONOPOLE[0][gGate - 1] += active ? 0.45 : 0.12;
  }

  // 36 Channels conductance & electromagnetic attraction potential
  for (const ch of CHANNELS) {
    const isDefined = activeChannelSet.has(ch.id);
    const hasA = pwGateSet.has(ch.gateA) || dwGateSet.has(ch.gateA);
    const hasB = pwGateSet.has(ch.gateB) || dwGateSet.has(ch.gateB);

    if (isDefined) {
      channelConductance[ch.id] = 1.0;
      // Permanent geodesic bridge across both gates
      fields.MAGNETIC_MONOPOLE[3][ch.gateA - 1] += 0.95;
      fields.MAGNETIC_MONOPOLE[3][ch.gateB - 1] += 0.95;
      fields.MAGNETIC_MONOPOLE[1][ch.gateA - 1] += 0.4;
      fields.MAGNETIC_MONOPOLE[1][ch.gateB - 1] += 0.4;
    } else if (hasA || hasB) {
      // Hanging gate: Monopole creates pure directional attraction toward missing harmonic gate
      channelConductance[ch.id] = 0.48;
      const present = hasA ? ch.gateA : ch.gateB;
      const missing = hasA ? ch.gateB : ch.gateA;
      fields.MAGNETIC_MONOPOLE[3][present - 1] += 0.45;
      fields.MAGNETIC_MONOPOLE[3][missing - 1] += 0.72; // Attractor well on missing harmonic opposite!
    } else {
      channelConductance[ch.id] = 0.14; // Open receptor channel
    }
  }

  // Tzolk'in (Draconic True) 13x20 harmonic phase coupling into Magnetic Monopole
  for (const act of dracTrue.activations) {
    const gIdx = act.address.gate - 1;
    const harmonicWeight = 0.15 + 0.25 * Math.sin(act.tzolkIn.harmonicPhase * Math.PI * 2) ** 2;
    fields.MAGNETIC_MONOPOLE[3][gIdx] += harmonicWeight;
    fields.MAGNETIC_MONOPOLE[0][gIdx] += harmonicWeight * 0.5;
    lineProfiles.MAGNETIC_MONOPOLE[act.address.line - 1] += harmonicWeight;
  }

  // ---------------------------------------------------------------------------
  // FIELD 3: NUCLEAR HEXAGRAM ACTIVATION (Dynamic Activation Field)
  // Derived strictly from the I Ching Nuclear operator N(b1..b6) = (b2,b3,b4,b3,b4,b5)
  // applied across all 4 symbolic charts, seeding latent activation basins and
  // tracking the 4 recursive attractors {1 Qian, 2 Kun, 63 Ji Ji, 64 Wei Ji}.
  // ---------------------------------------------------------------------------
  const nuclearAttractorLoad: Record<'1' | '2' | '63' | '64', number> = {
    '1': 0,
    '2': 0,
    '63': 0,
    '64': 0,
  };

  const chartWeights: Array<{ system: ChartSystem; w: number }> = [
    { system: 'TROPICAL_FUXI', w: 1.0 },
    { system: 'SIDEREAL_FAGAN_MAWANGDUI', w: 0.45 },
    { system: 'DRACONIC_MEAN_KINGWEN', w: 0.4 },
    { system: 'DRACONIC_TRUE_TZOLKIN', w: 0.35 },
  ];

  for (const { system, w } of chartWeights) {
    const layer = config.charts[system];
    for (const act of layer.activations) {
      const pW = BLACK_BOOK_PLANET_WEIGHTS[act.planet].massFactor;
      const ngIdx = act.address.nuclearGate - 1;
      const energy = pW * w * 0.42;

      // Nuclear field couples primarily into FOLLOWS (0, transformation) & EXPRESSES (2, activation)
      fields.NUCLEAR_ACTIVATION[0][ngIdx] += energy * 1.1;
      fields.NUCLEAR_ACTIVATION[1][ngIdx] += energy * 0.45;
      fields.NUCLEAR_ACTIVATION[2][ngIdx] += energy * 0.9;
      fields.NUCLEAR_ACTIVATION[3][ngIdx] += energy * 0.7;

      const attrKey = String(act.address.nuclearAttractor) as '1' | '2' | '63' | '64';
      nuclearAttractorLoad[attrKey] += energy;
      lineProfiles.NUCLEAR_ACTIVATION[act.address.line - 1] += energy;
    }
  }

  // Normalize line profiles & nuclear attractor loads
  for (const fid of FIELD_IDS) {
    const sum = lineProfiles[fid].reduce((a, b) => a + b, 0) || 1;
    lineProfiles[fid] = lineProfiles[fid].map((v) => Number((v / sum).toFixed(4)));
  }
  const attrSum =
    nuclearAttractorLoad['1'] +
      nuclearAttractorLoad['2'] +
      nuclearAttractorLoad['63'] +
      nuclearAttractorLoad['64'] || 1;
  for (const k of ['1', '2', '63', '64'] as const) {
    nuclearAttractorLoad[k] = Number((nuclearAttractorLoad[k] / attrSum).toFixed(4));
  }

  // Normalize each field's values to a clean bounded range while preserving distinct norms
  const tensor: FourFieldTensorState = {
    configId: config.id,
    fields,
    lineProfiles,
    channelConductance,
    centerCharge: computeCenterCharges(config, fields),
    nuclearAttractorLoad,
    fieldSummaries: {} as Record<TensorFieldId, FieldSummary>,
    constraints: {} as TensorConstraints,
    epoch: 0,
  };

  recomputeTensorMetrics(tensor, config, leftToneCount, rightToneCount);
  return tensor;
}

export function computeCenterCharges(
  config: BirthChartConfiguration,
  fields: Record<TensorFieldId, number[][]>
): Record<CenterId, number> {
  const charges = {} as Record<CenterId, number>;
  for (const cid of CENTER_IDS) {
    const c = CENTERS[cid];
    let energySum = 0;
    for (const g of c.gates) {
      const idx = g - 1;
      for (const fid of FIELD_IDS) {
        for (let s = 0; s < 4; s++) {
          energySum += fields[fid][s][idx];
        }
      }
    }
    const meanPerGate = energySum / (c.gates.length * 16);
    const defFloor =
      config.centerStates[cid] === 'DEFINED'
        ? 0.35
        : config.centerStates[cid] === 'UNDEFINED'
        ? 0.14
        : 0.05;
    charges[cid] = Number(Math.min(1.0, defFloor + Math.tanh(meanPerGate * 1.4) * 0.65).toFixed(4));
  }
  return charges;
}

export function recomputeTensorMetrics(
  tensor: FourFieldTensorState,
  config: BirthChartConfiguration,
  leftToneCount?: number,
  rightToneCount?: number
): void {
  const fieldMeta: Record<TensorFieldId, { label: string; primaryChart: ChartSystem; primarySTTypes: STTypeName[] }> = {
    PERSONALITY_CRYSTAL: {
      label: 'Personality Crystal (Witness / Evolution-Space)',
      primaryChart: 'TROPICAL_FUXI',
      primarySTTypes: ['FOLLOWS', 'EXPRESSES'],
    },
    DESIGN_CRYSTAL: {
      label: 'Design Crystal (Vehicle / Being-Structure)',
      primaryChart: 'SIDEREAL_FAGAN_MAWANGDUI',
      primarySTTypes: ['CONTAINS', 'NEAR'],
    },
    MAGNETIC_MONOPOLE: {
      label: 'Magnetic Monopole (G-Center Driver / Movement)',
      primaryChart: 'DRACONIC_TRUE_TZOLKIN',
      primarySTTypes: ['NEAR', 'FOLLOWS'],
    },
    NUCLEAR_ACTIVATION: {
      label: 'Nuclear Hexagram Activation (Dynamic Core Operator)',
      primaryChart: 'DRACONIC_MEAN_KINGWEN',
      primarySTTypes: ['FOLLOWS', 'EXPRESSES'],
    },
  };

  for (const fid of FIELD_IDS) {
    const mat = tensor.fields[fid];
    const stTypeEnergy: Record<STTypeName, number> = {
      FOLLOWS: 0,
      CONTAINS: 0,
      EXPRESSES: 0,
      NEAR: 0,
    };
    const gateEnergies: Array<{ gate: number; energy: number; nuclearGate: number }> = [];
    let nonZero = 0;

    for (let g = 0; g < 64; g++) {
      let gSum = 0;
      for (let s = 0; s < 4; s++) {
        const val = mat[s][g];
        stTypeEnergy[ST_NAMES[s]] += val;
        gSum += val;
        if (val > 0.05) nonZero++;
      }
      if (gSum > 0.05) {
        gateEnergies.push({
          gate: g + 1,
          energy: Number(gSum.toFixed(4)),
          nuclearGate: HEXAGRAMS[g + 1].nuclearGate,
        });
      }
    }

    gateEnergies.sort((a, b) => b.energy - a.energy);
    tensor.fieldSummaries[fid] = {
      fieldId: fid,
      label: fieldMeta[fid].label,
      primaryChart: fieldMeta[fid].primaryChart,
      primarySTTypes: fieldMeta[fid].primarySTTypes,
      frobeniusNorm: Number(frobeniusNorm(mat).toFixed(4)),
      sparsityRatio: Number((1 - nonZero / 256).toFixed(4)),
      activeGateCount: gateEnergies.length,
      dominantGates: gateEnergies.slice(0, 6),
      stTypeEnergy: {
        FOLLOWS: Number(stTypeEnergy.FOLLOWS.toFixed(3)),
        CONTAINS: Number(stTypeEnergy.CONTAINS.toFixed(3)),
        EXPRESSES: Number(stTypeEnergy.EXPRESSES.toFixed(3)),
        NEAR: Number(stTypeEnergy.NEAR.toFixed(3)),
      },
    };
  }

  // Pairwise Frobenius distances proving fields remain mathematically distinguishable
  const fieldDistinguishability: Record<string, number> = {};
  const crossFieldCoupling = {} as Record<TensorFieldId, Record<TensorFieldId, number>>;
  for (let i = 0; i < FIELD_IDS.length; i++) {
    const fi = FIELD_IDS[i];
    crossFieldCoupling[fi] = {} as Record<TensorFieldId, number>;
    for (let j = 0; j < FIELD_IDS.length; j++) {
      const fj = FIELD_IDS[j];
      crossFieldCoupling[fi][fj] = Number(cosineCoupling(tensor.fields[fi], tensor.fields[fj]).toFixed(4));
      if (i < j) {
        fieldDistinguishability[`${fi}__${fj}`] = Number(
          frobeniusDistance(tensor.fields[fi], tensor.fields[fj]).toFixed(4)
        );
      }
    }
  }

  // Structural Black Book constraints
  const definedCentersCount = CENTER_IDS.filter((c) => config.centerStates[c] === 'DEFINED').length;
  const openCentersCount = CENTER_IDS.filter((c) => config.centerStates[c] !== 'DEFINED').length;
  const splitBridgeFriction =
    config.definitionType === 'Single'
      ? 0.08
      : config.definitionType === 'Split'
      ? 0.42
      : config.definitionType === 'Triple Split'
      ? 0.68
      : config.definitionType === 'Quadruple Split'
      ? 0.85
      : 0.55; // Reflector (None) relies on transit/external sampling

  const hasDirectMotorThroat = config.activeChannels.some((c) => c.isMotorToThroat);
  const motorToThroatConductance = hasDirectMotorThroat
    ? 0.94
    : config.humanDesignType === 'Manifestor' || config.humanDesignType === 'Manifesting Generator'
    ? 0.82
    : config.centerStates.THROAT === 'DEFINED'
    ? 0.54
    : 0.28;

  const openCenterAmplification = Number((openCentersCount / 9).toFixed(4));

  // Admissibility mask across 64 gates (determined by active channels, hanging gates, and nuclear coupling)
  const gateAdmissibility = computeGateAdmissibilityMask(tensor, config);
  const admissibleGates = gateAdmissibility.filter((v) => v >= 0.45).length;

  // Degrees of Freedom: balance between defined structural channeling and open receptivity
  const degreesOfFreedom = Number(
    Math.max(
      0.12,
      Math.min(
        0.95,
        0.3 + openCenterAmplification * 0.42 + (1 - splitBridgeFriction) * 0.18 + (config.activeChannels.length / 36) * 0.1
      )
    ).toFixed(4)
  );

  // Variable cognition bias (-1 Left/Strategic to +1 Right/Receptive)
  let varBias = tensor.constraints?.variableCognitionBias ?? 0;
  if (leftToneCount !== undefined && rightToneCount !== undefined && leftToneCount + rightToneCount > 0) {
    varBias = Number(((rightToneCount - leftToneCount) / (leftToneCount + rightToneCount)).toFixed(4));
  }

  tensor.centerCharge = computeCenterCharges(config, tensor.fields);
  tensor.constraints = {
    degreesOfFreedom,
    admissibilityRatio: Number((admissibleGates / 64).toFixed(4)),
    motorToThroatConductance: Number(motorToThroatConductance.toFixed(4)),
    splitBridgeFriction: Number(splitBridgeFriction.toFixed(4)),
    openCenterAmplification,
    variableCognitionBias: varBias,
    fieldDistinguishability,
    crossFieldCoupling,
  };
}

/**
 * Returns a 64-element admissibility vector [0.15 .. 1.0] expressing how strongly the
 * four-field Black Book configuration permits semantic transitions through each gate.
 */
export function computeGateAdmissibilityMask(
  tensor: FourFieldTensorState,
  config: BirthChartConfiguration
): number[] {
  const mask = new Array<number>(64).fill(0.18);
  const hangingSet = new Set(config.hangingGates.map((h) => h.partnerGate));
  const activeGateSet = new Set(config.charts.TROPICAL_FUXI.activeGates);

  for (let g = 1; g <= 64; g++) {
    const idx = g - 1;
    const pE = tensor.fields.PERSONALITY_CRYSTAL.reduce((acc, row) => acc + row[idx], 0);
    const dE = tensor.fields.DESIGN_CRYSTAL.reduce((acc, row) => acc + row[idx], 0);
    const mE = tensor.fields.MAGNETIC_MONOPOLE.reduce((acc, row) => acc + row[idx], 0);
    const nE = tensor.fields.NUCLEAR_ACTIVATION.reduce((acc, row) => acc + row[idx], 0);

    let score = 0.16 + Math.tanh((pE + dE + mE * 0.75 + nE * 0.65) * 0.45) * 0.76;

    // Hanging gate electromagnetic attractor target has heightened receptivity
    if (hangingSet.has(g)) {
      score += 0.14;
    }
    // Defined center gates enjoy lower friction
    const center = HEXAGRAMS[g].center;
    if (config.centerStates[center] === 'DEFINED' && activeGateSet.has(g)) {
      score += 0.08;
    }
    mask[idx] = Number(Math.min(1.0, Math.max(0.12, score)).toFixed(4));
  }
  return mask;
}

/**
 * Dynamic Nuclear Hexagram Activation & Cross-Field Propagation Operator.
 * Takes an incoming 64-gate SpaceTime semantic stimulus vector, filters it through the
 * four-field tensor's Black Book constraints, computes the Nuclear Hexagram operator N(g),
 * propagates activation across the Magnetic Monopole 36-channel metric and 4 symbolic charts,
 * and mutates the live tensor state (preserving immutable structural identity).
 */
export function propagateSemanticStimulus(params: {
  tensor: FourFieldTensorState;
  config: BirthChartConfiguration;
  gateStimulus: number[]; // length 64
  penaltyCautionFactor?: number; // 0..1 from adaptive memory
  mode?: 'FOUR_FIELD' | 'UNCONSTRAINED' | 'SINGLE_FIELD';
}): {
  activatedGates: Array<{ gate: number; resonance: number; nuclearGate: number; chartSupport: number }>;
  nuclearFluxNorm: number;
  crossFieldPropagation: Record<TensorFieldId, number>;
  bridgeGatesCompleted: number[];
  hangingGateCompletions: Array<{ gate: number; partnerGate: number; channelId: string }>;
} {
  const { tensor, config, gateStimulus, penaltyCautionFactor = 0, mode = 'FOUR_FIELD' } = params;
  const admissibility =
    mode === 'UNCONSTRAINED'
      ? new Array<number>(64).fill(1.0)
      : computeGateAdmissibilityMask(tensor, config);

  const prevNuclearNorm = frobeniusNorm(tensor.fields.NUCLEAR_ACTIVATION);

  // Subtle relaxation decay on dynamic nuclear field (homeostatic return toward birth-chart attractor)
  for (let s = 0; s < 4; s++) {
    for (let g = 0; g < 64; g++) {
      tensor.fields.NUCLEAR_ACTIVATION[s][g] *= 0.91;
    }
  }

  const resonanceScores: Array<{ gate: number; resonance: number; nuclearGate: number; chartSupport: number }> = [];
  const fieldDeltas: Record<TensorFieldId, number> = {
    PERSONALITY_CRYSTAL: 0,
    DESIGN_CRYSTAL: 0,
    MAGNETIC_MONOPOLE: 0,
    NUCLEAR_ACTIVATION: 0,
  };

  // Evaluate resonance per gate under the 4-chart symbolic configuration
  const faganSet = new Set(config.charts.SIDEREAL_FAGAN_MAWANGDUI.activeGates);
  const dracMeanSet = new Set(config.charts.DRACONIC_MEAN_KINGWEN.activeGates);
  const dracTrueSet = new Set(config.charts.DRACONIC_TRUE_TZOLKIN.activeGates);
  const tropSet = new Set(config.charts.TROPICAL_FUXI.activeGates);

  for (let g = 1; g <= 64; g++) {
    const stim = gateStimulus[g - 1];
    if (stim <= 0.001) continue;

    const idx = g - 1;
    const hex = HEXAGRAMS[g];
    const centerState = config.centerStates[hex.center];

    // Count how many of the 4 symbolic charts reinforce this gate
    let chartSupport = 0;
    if (tropSet.has(g)) chartSupport += 1;
    if (faganSet.has(g)) chartSupport += 1;
    if (dracMeanSet.has(g)) chartSupport += 1;
    if (dracTrueSet.has(g)) chartSupport += 1;

    // Open centers amplify incoming transient stimulus (Black Book p. 25: undefined centers sample & amplify)
    const centerAmplification =
      mode === 'FOUR_FIELD'
        ? centerState === 'OPEN'
          ? 1.24
          : centerState === 'UNDEFINED'
          ? 1.12
          : 0.96
        : 1.0;

    // Penalty caution dampens reckless impulse while heightening scrutiny
    const cautionMod = 1 - penaltyCautionFactor * 0.22;

    const constrainedResonance =
      stim * admissibility[idx] * centerAmplification * (1 + chartSupport * 0.14) * cautionMod;

    resonanceScores.push({
      gate: g,
      resonance: Number(constrainedResonance.toFixed(4)),
      nuclearGate: hex.nuclearGate,
      chartSupport,
    });

    // 1. Nuclear Hexagram Activation Field update: direct + Nuclear projection N(g)
    const ngIdx = hex.nuclearGate - 1;
    const nGain = constrainedResonance * 0.52;
    tensor.fields.NUCLEAR_ACTIVATION[0][ngIdx] += nGain * 1.1; // FOLLOWS
    tensor.fields.NUCLEAR_ACTIVATION[2][idx] += nGain * 0.85; // EXPRESSES
    tensor.fields.NUCLEAR_ACTIVATION[3][ngIdx] += nGain * 0.55; // NEAR
    fieldDeltas.NUCLEAR_ACTIVATION += nGain;

    if (mode !== 'SINGLE_FIELD') {
      // 2. Propagate into Magnetic Monopole along 36-channel harmonic partner & Fu Xi Hamming-1 neighbors
      for (const ch of CHANNELS) {
        if (ch.gateA === g || ch.gateB === g) {
          const partner = ch.gateA === g ? ch.gateB : ch.gateA;
          const cond = tensor.channelConductance[ch.id] ?? 0.2;
          const prop = constrainedResonance * cond * 0.28;
          tensor.fields.MAGNETIC_MONOPOLE[3][partner - 1] += prop;
          tensor.fields.NUCLEAR_ACTIVATION[3][partner - 1] += prop * 0.4;
          fieldDeltas.MAGNETIC_MONOPOLE += prop;
        }
      }

      // 3. Feedback into Personality Crystal (conscious witness) & Design Crystal (somatic assimilation)
      const pFeedback = constrainedResonance * 0.14 * (1 - tensor.constraints.splitBridgeFriction * 0.35);
      tensor.fields.PERSONALITY_CRYSTAL[2][idx] += pFeedback;
      fieldDeltas.PERSONALITY_CRYSTAL += pFeedback;

      const dFeedback = constrainedResonance * 0.09; // Design crystal changes more slowly (vehicle inertia)
      tensor.fields.DESIGN_CRYSTAL[1][ngIdx] += dFeedback;
      fieldDeltas.DESIGN_CRYSTAL += dFeedback;
    } else {
      // Single-field baseline: only Personality Crystal updates
      const pFeedback = constrainedResonance * 0.14;
      tensor.fields.PERSONALITY_CRYSTAL[2][idx] += pFeedback;
      fieldDeltas.PERSONALITY_CRYSTAL += pFeedback;
    }

    // Fu Xi Hamming-1 subtle diffusion on Nuclear field
    for (let h = 1; h <= 64; h++) {
      if (hammingDistanceHexagram(g, h) === 1) {
        tensor.fields.NUCLEAR_ACTIVATION[3][h - 1] += nGain * 0.05;
      }
    }
  }

  // Clamp tensor entries to prevent unbounded blowup while keeping rich dynamics
  for (const fid of FIELD_IDS) {
    for (let s = 0; s < 4; s++) {
      for (let g = 0; g < 64; g++) {
        tensor.fields[fid][s][g] = Number(Math.min(4.5, tensor.fields[fid][s][g]).toFixed(4));
      }
    }
  }

  // Check if incoming stimulus temporarily completed any hanging gates (Black Book Composite Bridge mechanic!)
  const stimulatedSet = new Set(
    resonanceScores.filter((r) => r.resonance >= 0.22).map((r) => r.gate)
  );
  const hangingGateCompletions = config.hangingGates
    .filter((h) => stimulatedSet.has(h.partnerGate))
    .map((h) => ({ gate: h.gate, partnerGate: h.partnerGate, channelId: h.channelId }));

  const bridgeGatesCompleted = hangingGateCompletions.map((h) => h.partnerGate);

  tensor.epoch += 1;
  recomputeTensorMetrics(tensor, config);

  const postNuclearNorm = frobeniusNorm(tensor.fields.NUCLEAR_ACTIVATION);
  const nuclearFluxNorm = Number(
    Math.max(Math.abs(postNuclearNorm - prevNuclearNorm), fieldDeltas.NUCLEAR_ACTIVATION * 0.45).toFixed(4)
  );

  resonanceScores.sort((a, b) => b.resonance - a.resonance);

  return {
    activatedGates: resonanceScores.slice(0, 10),
    nuclearFluxNorm,
    crossFieldPropagation: {
      PERSONALITY_CRYSTAL: Number(fieldDeltas.PERSONALITY_CRYSTAL.toFixed(4)),
      DESIGN_CRYSTAL: Number(fieldDeltas.DESIGN_CRYSTAL.toFixed(4)),
      MAGNETIC_MONOPOLE: Number(fieldDeltas.MAGNETIC_MONOPOLE.toFixed(4)),
      NUCLEAR_ACTIVATION: Number(fieldDeltas.NUCLEAR_ACTIVATION.toFixed(4)),
    },
    bridgeGatesCompleted,
    hangingGateCompletions,
  };
}
