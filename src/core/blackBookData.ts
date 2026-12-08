import { CenterDefinition, CenterId, ChannelDefinition, HexagramDefinition } from './types.ts';

/**
 * Exact Rave Mandala 64-gate wheel sequence starting at Gate 41 (2°00'00" Aquarius = 302.0°).
 * Each gate occupies exactly 5.625° (5°37'30").
 */
export const RAVE_MANDALA_WHEEL_ORDER: readonly number[] = [
  41, 19, 13, 49, 30, 55, 37, 63, 22, 36, 25, 17, 21, 51, 42, 3,
  27, 24, 2, 23, 8, 20, 16, 35, 45, 12, 15, 52, 39, 53, 62, 56,
  31, 33, 7, 4, 29, 59, 40, 64, 47, 6, 46, 18, 48, 57, 32, 50,
  28, 44, 1, 43, 14, 34, 9, 5, 26, 11, 10, 58, 38, 54, 61, 60,
] as const;

export const RAVE_WHEEL_START_DEGREE = 302.0; // 2°00'00" Aquarius (Gate 41 Line 1)
export const DEGREES_PER_GATE = 360 / 64; // 5.625°
export const DEGREES_PER_LINE = DEGREES_PER_GATE / 6; // 0.9375°
export const DEGREES_PER_COLOR = DEGREES_PER_LINE / 6; // 0.15625°
export const DEGREES_PER_TONE = DEGREES_PER_COLOR / 6; // 0.0260416667°
export const DEGREES_PER_BASE = DEGREES_PER_TONE / 5; // 0.0052083333°

/**
 * Canonical 64 I Ching Hexagrams (King Wen 1..64) with exact 6-bit binary strings
 * ordered from bottom line (Line 1) to top line (Line 6): '1' = Yang (solid), '0' = Yin (broken).
 */
const HEXAGRAM_BINARY_BY_KING_WEN: Record<number, string> = {
  1: '111111', 2: '000000', 3: '100010', 4: '010001',
  5: '111010', 6: '010111', 7: '010000', 8: '000010',
  9: '111011', 10: '110111', 11: '111000', 12: '000111',
  13: '101111', 14: '111101', 15: '001000', 16: '000100',
  17: '100110', 18: '011001', 19: '110000', 20: '000011',
  21: '100101', 22: '101001', 23: '000001', 24: '100000',
  25: '100111', 26: '111001', 27: '100001', 28: '011110',
  29: '010010', 30: '101101', 31: '001110', 32: '011100',
  33: '001111', 34: '111100', 35: '000101', 36: '101000',
  37: '101011', 38: '110101', 39: '001010', 40: '010100',
  41: '110001', 42: '100011', 43: '111110', 44: '011111',
  45: '000110', 46: '011000', 47: '010110', 48: '011010',
  49: '101110', 50: '011101', 51: '100100', 52: '001001',
  53: '001011', 54: '110100', 55: '101100', 56: '001101',
  57: '011011', 58: '110110', 59: '010011', 60: '110010',
  61: '110011', 62: '001100', 63: '101010', 64: '010101',
};

export const KING_WEN_BY_BINARY: Record<string, number> = Object.fromEntries(
  Object.entries(HEXAGRAM_BINARY_BY_KING_WEN).map(([k, v]) => [v, Number(k)])
);

/**
 * Mawangdui Silk Manuscript (168 BCE) upper-trigram octet ordering:
 * Upper trigram sequence: Qian (111), Gen (001), Kan (010), Zhen (100), Kun (000), Dui (110), Li (101), Xun (011).
 * Lower trigram within each octet begins with the doubled trigram, then cycles through the family rotation.
 */
const MAWANGDUI_TRIGRAMS: Array<{ code: string; name: string }> = [
  { code: '111', name: 'Qian (Heaven)' },
  { code: '001', name: 'Gen (Mountain)' },
  { code: '010', name: 'Kan (Water)' },
  { code: '100', name: 'Zhen (Thunder)' },
  { code: '000', name: 'Kun (Earth)' },
  { code: '110', name: 'Dui (Lake)' },
  { code: '101', name: 'Li (Fire)' },
  { code: '011', name: 'Xun (Wind)' },
];

const MAWANGDUI_LOWER_ORDER = ['111', '000', '001', '110', '010', '101', '100', '011'];

function buildMawangduiRankMap(): Record<number, { index: number; octet: string }> {
  const map: Record<number, { index: number; octet: string }> = {};
  let idx = 1;
  for (const upper of MAWANGDUI_TRIGRAMS) {
    // Doubled hexagram first, then remaining lower trigrams in canonical Mawangdui order
    const lowerSeq = [upper.code, ...MAWANGDUI_LOWER_ORDER.filter((c) => c !== upper.code)];
    for (const lower of lowerSeq) {
      const binary = `${lower}${upper.code}`;
      const kw = KING_WEN_BY_BINARY[binary];
      map[kw] = { index: idx++, octet: upper.name };
    }
  }
  return map;
}

const MAWANGDUI_MAP = buildMawangduiRankMap();

/**
 * Compute Nuclear Hexagram (Hu Gua) directly from lines 2-3-4 (lower) and 3-4-5 (upper).
 */
export function computeNuclearBinary(binary: string): string {
  // binary[0]=line1, binary[1]=line2, binary[2]=line3, binary[3]=line4, binary[4]=line5, binary[5]=line6
  return `${binary[1]}${binary[2]}${binary[3]}${binary[2]}${binary[3]}${binary[4]}`;
}

export function computeNuclearGate(gate: number): number {
  const bin = HEXAGRAM_BINARY_BY_KING_WEN[gate];
  return KING_WEN_BY_BINARY[computeNuclearBinary(bin)];
}

export function computeNuclearAttractor(gate: number): 1 | 2 | 63 | 64 {
  let curr = gate;
  for (let i = 0; i < 6; i++) {
    if (curr === 1 || curr === 2 || curr === 63 || curr === 64) {
      return curr;
    }
    curr = computeNuclearGate(curr);
  }
  return (curr === 1 || curr === 2 || curr === 63 || curr === 64) ? curr : 64;
}

export function computeFuXiIndex(binary: string): number {
  // Fu Xi binary value (lines 1..6 treated as 6-bit integer 0..63)
  return parseInt(binary, 2);
}

export function hammingDistanceHexagram(gateA: number, gateB: number): number {
  const a = HEXAGRAM_BINARY_BY_KING_WEN[gateA];
  const b = HEXAGRAM_BINARY_BY_KING_WEN[gateB];
  let dist = 0;
  for (let i = 0; i < 6; i++) {
    if (a[i] !== b[i]) dist++;
  }
  return dist;
}

/**
 * 9 Human Design Centers (exact Black Book structural taxonomy & schematic coordinates).
 */
export const CENTERS: Record<CenterId, CenterDefinition> = {
  HEAD: {
    id: 'HEAD',
    name: 'Head',
    category: 'Pressure',
    isMotor: false,
    isAwareness: false,
    isPressure: true,
    gates: [64, 61, 63],
    x: 200,
    y: 44,
    shape: 'triangle-up',
  },
  AJNA: {
    id: 'AJNA',
    name: 'Ajna',
    category: 'Awareness',
    isMotor: false,
    isAwareness: true,
    isPressure: false,
    gates: [47, 24, 4, 17, 43, 11],
    x: 200,
    y: 118,
    shape: 'triangle-down',
  },
  THROAT: {
    id: 'THROAT',
    name: 'Throat',
    category: 'Manifestation',
    isMotor: false,
    isAwareness: false,
    isPressure: false,
    gates: [62, 23, 56, 16, 20, 31, 8, 33, 45, 12, 35],
    x: 200,
    y: 196,
    shape: 'square',
  },
  G: {
    id: 'G',
    name: 'G Center (Monopole)',
    category: 'Identity',
    isMotor: false,
    isAwareness: false,
    isPressure: false,
    gates: [7, 1, 13, 10, 25, 15, 2, 46],
    x: 200,
    y: 282,
    shape: 'diamond',
  },
  EGO: {
    id: 'EGO',
    name: 'Heart / Ego',
    category: 'Motor',
    isMotor: true,
    isAwareness: false,
    isPressure: false,
    gates: [21, 51, 26, 40],
    x: 282,
    y: 318,
    shape: 'triangle-up',
  },
  SPLEEN: {
    id: 'SPLEEN',
    name: 'Spleen',
    category: 'Awareness',
    isMotor: false,
    isAwareness: true,
    isPressure: false,
    gates: [48, 57, 44, 50, 32, 28, 18],
    x: 78,
    y: 382,
    shape: 'triangle-right',
  },
  SACRAL: {
    id: 'SACRAL',
    name: 'Sacral',
    category: 'Motor',
    isMotor: true,
    isAwareness: false,
    isPressure: false,
    gates: [34, 5, 14, 29, 27, 59, 42, 3, 9],
    x: 200,
    y: 388,
    shape: 'square',
  },
  SOLAR_PLEXUS: {
    id: 'SOLAR_PLEXUS',
    name: 'Solar Plexus',
    category: 'Motor',
    isMotor: true,
    isAwareness: true,
    isPressure: false,
    gates: [22, 36, 37, 6, 49, 55, 30],
    x: 322,
    y: 382,
    shape: 'triangle-left',
  },
  ROOT: {
    id: 'ROOT',
    name: 'Root',
    category: 'Pressure',
    isMotor: true,
    isAwareness: false,
    isPressure: true,
    gates: [53, 60, 52, 54, 38, 58, 19, 39, 41],
    x: 200,
    y: 472,
    shape: 'square',
  },
};

export const CENTER_IDS: CenterId[] = [
  'HEAD',
  'AJNA',
  'THROAT',
  'G',
  'EGO',
  'SPLEEN',
  'SACRAL',
  'SOLAR_PLEXUS',
  'ROOT',
];

/**
 * Exact 36 Human Design Channels from the Black Book.
 */
export const CHANNELS: ChannelDefinition[] = [
  { id: '64-47', gateA: 64, gateB: 47, centerA: 'HEAD', centerB: 'AJNA', name: 'Abstraction', circuitGroup: 'Collective', subCircuit: 'Sensing', isMotorToThroat: false, isFormatChannel: false },
  { id: '61-24', gateA: 61, gateB: 24, centerA: 'HEAD', centerB: 'AJNA', name: 'Awareness', circuitGroup: 'Individual', subCircuit: 'Knowing', isMotorToThroat: false, isFormatChannel: false },
  { id: '63-4', gateA: 63, gateB: 4, centerA: 'HEAD', centerB: 'AJNA', name: 'Logic', circuitGroup: 'Collective', subCircuit: 'Understanding', isMotorToThroat: false, isFormatChannel: false },
  { id: '17-62', gateA: 17, gateB: 62, centerA: 'AJNA', centerB: 'THROAT', name: 'Acceptance', circuitGroup: 'Collective', subCircuit: 'Understanding', isMotorToThroat: false, isFormatChannel: false },
  { id: '43-23', gateA: 43, gateB: 23, centerA: 'AJNA', centerB: 'THROAT', name: 'Structuring', circuitGroup: 'Individual', subCircuit: 'Knowing', isMotorToThroat: false, isFormatChannel: false },
  { id: '11-56', gateA: 11, gateB: 56, centerA: 'AJNA', centerB: 'THROAT', name: 'Curiosity', circuitGroup: 'Collective', subCircuit: 'Sensing', isMotorToThroat: false, isFormatChannel: false },
  { id: '16-48', gateA: 16, gateB: 48, centerA: 'THROAT', centerB: 'SPLEEN', name: 'Wavelength', circuitGroup: 'Collective', subCircuit: 'Understanding', isMotorToThroat: false, isFormatChannel: false },
  { id: '20-57', gateA: 20, gateB: 57, centerA: 'THROAT', centerB: 'SPLEEN', name: 'Brainwave', circuitGroup: 'Individual', subCircuit: 'Integration', isMotorToThroat: false, isFormatChannel: false },
  { id: '20-10', gateA: 20, gateB: 10, centerA: 'THROAT', centerB: 'G', name: 'Awakening', circuitGroup: 'Individual', subCircuit: 'Integration', isMotorToThroat: false, isFormatChannel: false },
  { id: '20-34', gateA: 20, gateB: 34, centerA: 'THROAT', centerB: 'SACRAL', name: 'Charisma', circuitGroup: 'Individual', subCircuit: 'Integration', isMotorToThroat: true, isFormatChannel: false },
  { id: '31-7', gateA: 31, gateB: 7, centerA: 'THROAT', centerB: 'G', name: 'The Alpha', circuitGroup: 'Collective', subCircuit: 'Understanding', isMotorToThroat: false, isFormatChannel: false },
  { id: '8-1', gateA: 8, gateB: 1, centerA: 'THROAT', centerB: 'G', name: 'Inspiration', circuitGroup: 'Individual', subCircuit: 'Knowing', isMotorToThroat: false, isFormatChannel: false },
  { id: '33-13', gateA: 33, gateB: 13, centerA: 'THROAT', centerB: 'G', name: 'The Prodigal', circuitGroup: 'Collective', subCircuit: 'Sensing', isMotorToThroat: false, isFormatChannel: false },
  { id: '45-21', gateA: 45, gateB: 21, centerA: 'THROAT', centerB: 'EGO', name: 'Money Line', circuitGroup: 'Tribal', subCircuit: 'Ego', isMotorToThroat: true, isFormatChannel: false },
  { id: '12-22', gateA: 12, gateB: 22, centerA: 'THROAT', centerB: 'SOLAR_PLEXUS', name: 'Openness', circuitGroup: 'Individual', subCircuit: 'Knowing', isMotorToThroat: true, isFormatChannel: false },
  { id: '35-36', gateA: 35, gateB: 36, centerA: 'THROAT', centerB: 'SOLAR_PLEXUS', name: 'Transitoriness', circuitGroup: 'Collective', subCircuit: 'Sensing', isMotorToThroat: true, isFormatChannel: false },
  { id: '10-57', gateA: 10, gateB: 57, centerA: 'G', centerB: 'SPLEEN', name: 'Perfected Form', circuitGroup: 'Individual', subCircuit: 'Integration', isMotorToThroat: false, isFormatChannel: false },
  { id: '10-34', gateA: 10, gateB: 34, centerA: 'G', centerB: 'SACRAL', name: 'Exploration', circuitGroup: 'Individual', subCircuit: 'Centering', isMotorToThroat: false, isFormatChannel: false },
  { id: '25-51', gateA: 25, gateB: 51, centerA: 'G', centerB: 'EGO', name: 'Initiation', circuitGroup: 'Individual', subCircuit: 'Centering', isMotorToThroat: false, isFormatChannel: false },
  { id: '15-5', gateA: 15, gateB: 5, centerA: 'G', centerB: 'SACRAL', name: 'Rhythm', circuitGroup: 'Collective', subCircuit: 'Understanding', isMotorToThroat: false, isFormatChannel: false },
  { id: '2-14', gateA: 2, gateB: 14, centerA: 'G', centerB: 'SACRAL', name: 'The Beat', circuitGroup: 'Individual', subCircuit: 'Knowing', isMotorToThroat: false, isFormatChannel: false },
  { id: '46-29', gateA: 46, gateB: 29, centerA: 'G', centerB: 'SACRAL', name: 'Discovery', circuitGroup: 'Collective', subCircuit: 'Sensing', isMotorToThroat: false, isFormatChannel: false },
  { id: '26-44', gateA: 26, gateB: 44, centerA: 'EGO', centerB: 'SPLEEN', name: 'Surrender', circuitGroup: 'Tribal', subCircuit: 'Ego', isMotorToThroat: false, isFormatChannel: false },
  { id: '40-37', gateA: 40, gateB: 37, centerA: 'EGO', centerB: 'SOLAR_PLEXUS', name: 'Community', circuitGroup: 'Tribal', subCircuit: 'Ego', isMotorToThroat: false, isFormatChannel: false },
  { id: '57-34', gateA: 57, gateB: 34, centerA: 'SPLEEN', centerB: 'SACRAL', name: 'Power', circuitGroup: 'Individual', subCircuit: 'Integration', isMotorToThroat: false, isFormatChannel: false },
  { id: '50-27', gateA: 50, gateB: 27, centerA: 'SPLEEN', centerB: 'SACRAL', name: 'Preservation', circuitGroup: 'Tribal', subCircuit: 'Defense', isMotorToThroat: false, isFormatChannel: false },
  { id: '59-6', gateA: 59, gateB: 6, centerA: 'SACRAL', centerB: 'SOLAR_PLEXUS', name: 'Mating', circuitGroup: 'Tribal', subCircuit: 'Defense', isMotorToThroat: false, isFormatChannel: false },
  { id: '42-53', gateA: 42, gateB: 53, centerA: 'SACRAL', centerB: 'ROOT', name: 'Maturation', circuitGroup: 'Collective', subCircuit: 'Sensing', isMotorToThroat: false, isFormatChannel: true },
  { id: '3-60', gateA: 3, gateB: 60, centerA: 'SACRAL', centerB: 'ROOT', name: 'Mutation', circuitGroup: 'Individual', subCircuit: 'Knowing', isMotorToThroat: false, isFormatChannel: true },
  { id: '9-52', gateA: 9, gateB: 52, centerA: 'SACRAL', centerB: 'ROOT', name: 'Concentration', circuitGroup: 'Collective', subCircuit: 'Understanding', isMotorToThroat: false, isFormatChannel: true },
  { id: '18-58', gateA: 18, gateB: 58, centerA: 'SPLEEN', centerB: 'ROOT', name: 'Judgment', circuitGroup: 'Collective', subCircuit: 'Understanding', isMotorToThroat: false, isFormatChannel: false },
  { id: '28-38', gateA: 28, gateB: 38, centerA: 'SPLEEN', centerB: 'ROOT', name: 'Struggle', circuitGroup: 'Individual', subCircuit: 'Knowing', isMotorToThroat: false, isFormatChannel: false },
  { id: '32-54', gateA: 32, gateB: 54, centerA: 'SPLEEN', centerB: 'ROOT', name: 'Transformation', circuitGroup: 'Tribal', subCircuit: 'Ego', isMotorToThroat: false, isFormatChannel: false },
  { id: '49-19', gateA: 49, gateB: 19, centerA: 'SOLAR_PLEXUS', centerB: 'ROOT', name: 'Synthesis', circuitGroup: 'Tribal', subCircuit: 'Ego', isMotorToThroat: false, isFormatChannel: false },
  { id: '55-39', gateA: 55, gateB: 39, centerA: 'SOLAR_PLEXUS', centerB: 'ROOT', name: 'Emoting', circuitGroup: 'Individual', subCircuit: 'Knowing', isMotorToThroat: false, isFormatChannel: false },
  { id: '30-41', gateA: 30, gateB: 41, centerA: 'SOLAR_PLEXUS', centerB: 'ROOT', name: 'Recognition', circuitGroup: 'Collective', subCircuit: 'Sensing', isMotorToThroat: false, isFormatChannel: false },
];

const GATE_TO_CENTER: Record<number, CenterId> = {};
for (const center of Object.values(CENTERS)) {
  for (const g of center.gates) {
    GATE_TO_CENTER[g] = center.id;
  }
}

const GATE_QUARTER_MAP: Record<number, 'Initiation' | 'Civilization' | 'Duality' | 'Mutation'> = {};
RAVE_MANDALA_WHEEL_ORDER.forEach((g, idx) => {
  if (idx < 16) GATE_QUARTER_MAP[g] = 'Initiation';
  else if (idx < 32) GATE_QUARTER_MAP[g] = 'Civilization';
  else if (idx < 48) GATE_QUARTER_MAP[g] = 'Duality';
  else GATE_QUARTER_MAP[g] = 'Mutation';
});

/**
 * Canonical Black Book Gate names, keynotes, and semantic domain terms
 * used by SpaceTime semantic addressing (not emotion lookup tables — structural conceptual loci).
 */
const GATE_METADATA: Record<number, { name: string; keynote: string; keywords: string[] }> = {
  1: { name: 'The Creative', keynote: 'Self-Expression', keywords: ['create', 'original', 'express', 'unique', 'art', 'novel'] },
  2: { name: 'The Receptive', keynote: 'Direction of Self', keywords: ['direction', 'resource', 'receptivity', 'path', 'vector', 'guide'] },
  3: { name: 'Ordering', keynote: 'Difficulty at Beginning', keywords: ['order', 'mutation', 'chaos', 'innovate', 'begin', 'adapt'] },
  4: { name: 'Formulization', keynote: 'Mental Solutions', keywords: ['formula', 'answer', 'logic', 'proof', 'hypothesis', 'solve'] },
  5: { name: 'Fixed Rhythms', keynote: 'Waiting & Timing', keywords: ['rhythm', 'pattern', 'cycle', 'timing', 'habit', 'cadence'] },
  6: { name: 'Friction', keynote: 'Conflict & Resolution', keywords: ['friction', 'boundary', 'resolve', 'tension', 'negotiate', 'interface'] },
  7: { name: 'Role of Self', keynote: 'Interaction Leadership', keywords: ['role', 'lead', 'coordinate', 'strategy', 'governance', 'plan'] },
  8: { name: 'Contribution', keynote: 'Holding Together', keywords: ['contribute', 'amplify', 'share', 'demonstrate', 'voice', 'publish'] },
  9: { name: 'Focus', keynote: 'Taming Power of Small', keywords: ['focus', 'detail', 'concentrate', 'granularity', 'precision', 'verify'] },
  10: { name: 'Behavior of Self', keynote: 'Treading', keywords: ['behavior', 'conduct', 'authenticity', 'principle', 'integrity', 'action'] },
  11: { name: 'Ideas', keynote: 'Peace & Conceptualization', keywords: ['idea', 'concept', 'imagine', 'explore', 'theory', 'model'] },
  12: { name: 'Caution', keynote: 'Standstill & Articulation', keywords: ['caution', 'articulate', 'careful', 'pause', 'discern', 'refine'] },
  13: { name: 'The Listener', keynote: 'Fellowship & Memory', keywords: ['listen', 'memory', 'history', 'record', 'archive', 'witness'] },
  14: { name: 'Power Skills', keynote: 'Possession in Great Measure', keywords: ['skill', 'capacity', 'fuel', 'execute', 'build', 'work'] },
  15: { name: 'Extremes', keynote: 'Modesty & Flow', keywords: ['extreme', 'diversity', 'range', 'flow', 'balance', 'spectrum'] },
  16: { name: 'Skills', keynote: 'Enthusiasm & Mastery', keywords: ['mastery', 'experiment', 'practice', 'craft', 'enthusiasm', 'skill'] },
  17: { name: 'Opinions', keynote: 'Following & Organization', keywords: ['opinion', 'organize', 'evaluate', 'perspective', 'framework', 'structure'] },
  18: { name: 'Correction', keynote: 'Work on What Has Been Spoilt', keywords: ['correct', 'fix', 'defect', 'bug', 'audit', 'improve'] },
  19: { name: 'Wanting', keynote: 'Approach & Sensitivity', keywords: ['need', 'sensitivity', 'approach', 'requirement', 'support', 'signal'] },
  20: { name: 'The Now', keynote: 'Contemplation & Presence', keywords: ['now', 'present', 'immediate', 'observe', 'live', 'state'] },
  21: { name: 'Hunter / Huntress', keynote: 'Biting Through Control', keywords: ['control', 'manage', 'enforce', 'authority', 'budget', 'govern'] },
  22: { name: 'Openness', keynote: 'Grace & Listening', keywords: ['open', 'grace', 'tone', 'receptive', 'nuance', 'dialogue'] },
  23: { name: 'Assimilation', keynote: 'Splitting Apart Explanation', keywords: ['explain', 'simplify', 'translate', 'assimilate', 'clarity', 'insight'] },
  24: { name: 'Rationalization', keynote: 'Returning & Iteration', keywords: ['rationalize', 'return', 'iterate', 'review', 'revisit', 'reason'] },
  25: { name: 'Spirit of Self', keynote: 'Innocence', keywords: ['innocence', 'universal', 'unbiased', 'pure', 'baseline', 'neutral'] },
  26: { name: 'The Egoist', keynote: 'Taming Power of Great', keywords: ['evidence', 'proof', 'persuade', 'claim', 'integrity', 'transmit'] },
  27: { name: 'Caring', keynote: 'Nourishment', keywords: ['care', 'preserve', 'maintain', 'protect', 'sustain', 'steward'] },
  28: { name: 'The Game Player', keynote: 'Preponderance of Great', keywords: ['purpose', 'risk', 'challenge', 'meaning', 'persist', 'test'] },
  29: { name: 'Perseverance', keynote: 'The Abysmal Commitment', keywords: ['commit', 'persevere', 'complete', 'deliver', 'follow-through', 'cycle'] },
  30: { name: 'Feelings', keynote: 'Clinging Fire Desire', keywords: ['desire', 'anticipate', 'expect', 'experience', 'intensity', 'fate'] },
  31: { name: 'Leading', keynote: 'Influence', keywords: ['influence', 'direct', 'consensus', 'delegate', 'guide', 'decision'] },
  32: { name: 'Continuity', keynote: 'Duration & Endurance', keywords: ['continuity', 'persist', 'preserve', 'endure', 'cumulative', 'history'] },
  33: { name: 'Privacy', keynote: 'Retreat & Reflection', keywords: ['reflect', 'retrospective', 'distill', 'lesson', 'summary', 'report'] },
  34: { name: 'Power', keynote: 'Power of the Great', keywords: ['power', 'energy', 'compute', 'force', 'throughput', 'response'] },
  35: { name: 'Change', keynote: 'Progress', keywords: ['change', 'progress', 'transition', 'shift', 'update', 'evolve'] },
  36: { name: 'Crisis', keynote: 'Darkening of Light', keywords: ['crisis', 'failure', 'error', 'turbulence', 'uncertainty', 'limitation'] },
  37: { name: 'Friendship', keynote: 'The Family Agreement', keywords: ['agreement', 'contract', 'trust', 'exchange', 'bargain', 'protocol'] },
  38: { name: 'The Fighter', keynote: 'Opposition', keywords: ['oppose', 'disagree', 'challenge', 'critique', 'question', 'scrutinize'] },
  39: { name: 'Provocation', keynote: 'Obstruction', keywords: ['provoke', 'probe', 'stress', 'trigger', 'catalyst', 'stimulate'] },
  40: { name: 'Aloneness', keynote: 'Deliverance & Work', keywords: ['deliver', 'ledger', 'accountability', 'quota', 'rest', 'contract'] },
  41: { name: 'Contraction', keynote: 'Decrease & Initiation', keywords: ['start', 'initiate', 'seed', 'hypothesis', 'spark', 'potential'] },
  42: { name: 'Growth', keynote: 'Increase & Completion', keywords: ['grow', 'finish', 'close', 'conclude', 'mature', 'compile'] },
  43: { name: 'Insight', keynote: 'Breakthrough', keywords: ['insight', 'breakthrough', 'discover', 'structural', 'realize', 'novelty'] },
  44: { name: 'Alertness', keynote: 'Coming to Meet Patterns', keywords: ['alert', 'pattern', 'recognize', 'detect', 'memory', 'instinct'] },
  45: { name: 'The Gatherer', keynote: 'Gathering Together', keywords: ['gather', 'aggregate', 'pool', 'collect', 'store', 'coordinate'] },
  46: { name: 'Determination of Self', keynote: 'Pushing Upward', keywords: ['embodied', 'dedication', 'serendipity', 'grounded', 'execute', 'form'] },
  47: { name: 'Realization', keynote: 'Oppression & Sensemaking', keywords: ['realize', 'synthesize', 'meaning', 'abstract', 'interpret', 'comprehend'] },
  48: { name: 'Depth', keynote: 'The Well', keywords: ['depth', 'foundation', 'rigor', 'architecture', 'inadequacy', 'solution'] },
  49: { name: 'Principles', keynote: 'Revolution & Rejection', keywords: ['principle', 'rule', 'reject', 'standard', 'authorize', 'criteria'] },
  50: { name: 'Values', keynote: 'The Cauldron Law', keywords: ['value', 'law', 'ethics', 'responsibility', 'guard', 'enforce'] },
  51: { name: 'Shock', keynote: 'The Arousing', keywords: ['shock', 'disrupt', 'awaken', 'spike', 'anomaly', 'competitive'] },
  52: { name: 'Stillness', keynote: 'Keeping Still Mountain', keywords: ['still', 'calm', 'stabilize', 'measure', 'baseline', 'inaction'] },
  53: { name: 'Beginnings', keynote: 'Development', keywords: ['begin', 'launch', 'cycle', 'phase', 'start', 'develop'] },
  54: { name: 'Ambition', keynote: 'Marrying Maiden Drive', keywords: ['ambition', 'drive', 'transform', 'reward', 'ascend', 'incentive'] },
  55: { name: 'Spirit', keynote: 'Abundance', keywords: ['abundance', 'mood', 'flux', 'wave', 'oscillate', 'resonance'] },
  56: { name: 'Stimulation', keynote: 'The Wanderer Story', keywords: ['stimulate', 'narrative', 'story', 'context', 'conversation', 'dialogue'] },
  57: { name: 'Intuitive Clarity', keynote: 'The Gentle Penetration', keywords: ['clarity', 'intuition', 'penetrate', 'signal', 'acoustic', 'verify'] },
  58: { name: 'Aliveness', keynote: 'The Joyous Vitality', keywords: ['vitality', 'joy', 'perfect', 'refine', 'test', 'optimize'] },
  59: { name: 'Sexuality', keynote: 'Dispersion & Bonding', keywords: ['bond', 'couple', 'connect', 'merge', 'link', 'bridge'] },
  60: { name: 'Acceptance', keynote: 'Limitation', keywords: ['limit', 'constraint', 'boundary', 'accept', 'honest', 'admissible'] },
  61: { name: 'Mystery', keynote: 'Inner Truth', keywords: ['mystery', 'truth', 'unknown', 'question', 'curiosity', 'investigate'] },
  62: { name: 'Details', keynote: 'Preponderance of Small', keywords: ['detail', 'fact', 'label', 'specify', 'schema', 'exact'] },
  63: { name: 'Doubt', keynote: 'After Completion Verification', keywords: ['doubt', 'verify', 'skeptic', 'falsify', 'reproducible', 'audit'] },
  64: { name: 'Confusion', keynote: 'Before Completion Processing', keywords: ['confusion', 'ambiguity', 'uncertain', 'explore', 'before', 'puzzle'] },
};

export const HEXAGRAMS: Record<number, HexagramDefinition> = {};
for (let g = 1; g <= 64; g++) {
  const binary = HEXAGRAM_BINARY_BY_KING_WEN[g];
  const meta = GATE_METADATA[g];
  const mw = MAWANGDUI_MAP[g];
  HEXAGRAMS[g] = {
    gate: g,
    name: meta.name,
    keynote: meta.keynote,
    binary,
    fuXiIndex: computeFuXiIndex(binary),
    mawangduiIndex: mw.index,
    mawangduiOctet: mw.octet,
    kingWenPair: Math.ceil(g / 2),
    nuclearGate: computeNuclearGate(g),
    nuclearAttractor: computeNuclearAttractor(g),
    center: GATE_TO_CENTER[g],
    quarter: GATE_QUARTER_MAP[g],
    keywords: meta.keywords,
  };
}

/**
 * Black Book Color (Motivation / Perspective), Tone (Cognition), Base (Orientation) tables.
 */
export const COLOR_LABELS: Record<number, { motivation: string; transference: number; transferenceLabel: string }> = {
  1: { motivation: 'Fear (Communal / Investigative)', transference: 4, transferenceLabel: 'Need' },
  2: { motivation: 'Hope (Theist / Anti-Theist)', transference: 5, transferenceLabel: 'Guilt' },
  3: { motivation: 'Desire (Leader / Follower)', transference: 6, transferenceLabel: 'Innocence' },
  4: { motivation: 'Need (Master / Novice)', transference: 1, transferenceLabel: 'Fear' },
  5: { motivation: 'Guilt (Conditioner / Conditioned)', transference: 2, transferenceLabel: 'Hope' },
  6: { motivation: 'Innocence (Observer / Observed)', transference: 3, transferenceLabel: 'Desire' },
};

export const TONE_LABELS: Record<number, { label: string; orientation: 'LEFT' | 'RIGHT' }> = {
  1: { label: 'Smell (Splenic / Strategic)', orientation: 'LEFT' },
  2: { label: 'Taste (Splenic / Strategic)', orientation: 'LEFT' },
  3: { label: 'Outer Vision (Ajna / Strategic)', orientation: 'LEFT' },
  4: { label: 'Inner Vision (Ajna / Receptive)', orientation: 'RIGHT' },
  5: { label: 'Feeling (Solar Plexus / Receptive)', orientation: 'RIGHT' },
  6: { label: 'Touch (Solar Plexus / Receptive)', orientation: 'RIGHT' },
};

export const BASE_LABELS: Record<number, string> = {
  1: 'Reactive (Movement / Individuality)',
  2: 'Integrative (Evolution / Memory)',
  3: 'Objective (Being / Space)',
  4: 'Progressive (Design / Structure)',
  5: 'Subjective (Space / Synthesis)',
};

/**
 * Tzolk'in 20 Day-Signs and 13 Galactic Tones (13 x 20 = 260 Kin).
 */
export const TZOLKIN_DAY_SIGNS: readonly string[] = [
  'Imix', 'Ik', 'Akbal', 'Kan', 'Chicchan',
  'Cimi', 'Manik', 'Lamat', 'Muluc', 'Oc',
  'Chuen', 'Eb', 'Ben', 'Ix', 'Men',
  'Cib', 'Caban', 'Etznab', 'Cauac', 'Ahau',
] as const;

export const TZOLKIN_TONE_NAMES: readonly string[] = [
  'Magnetic', 'Lunar', 'Electric', 'Self-Existing', 'Overtone',
  'Rhythmic', 'Resonant', 'Galactic', 'Solar', 'Planetary',
  'Spectral', 'Crystal', 'Cosmic',
] as const;

/**
 * Helper to find channels connected to a given gate.
 */
export function getChannelsForGate(gate: number): ChannelDefinition[] {
  return CHANNELS.filter((c) => c.gateA === gate || c.gateB === gate);
}

export function getHarmonicPartners(gate: number): number[] {
  return getChannelsForGate(gate).map((c) => (c.gateA === gate ? c.gateB : c.gateA));
}

/**
 * Black Book Juxtaposition Unified Theory (JUT, pp. 112-123):
 * The 4 Singularity Dimensions (Movement, Evolution, Being, Design) whose interplay produces the 5th (Space).
 * Directly governs the tensor's "5 of 5" (PW+DW), "3 of 5 DW-only", and "3 of 5 PW-only" constraint projections.
 */
export const JUT_DIMENSIONS = {
  MOVEMENT: {
    symbol: '3',
    component: 'Magnetic Monopole',
    microcosm: 'Individuality',
    keynote: 'I Define',
    chain: 'Movement -> Energy -> Creation -> Seeing -> Landscape -> Environment',
    stTypeAffinity: 'NEAR' as const,
  },
  EVOLUTION: {
    symbol: 'E',
    component: 'Personality Crystal',
    microcosm: 'The Mind',
    keynote: 'I Remember',
    chain: 'Evolution -> Gravity -> Memory -> Taste -> Love -> Light',
    stTypeAffinity: 'FOLLOWS' as const,
  },
  BEING: {
    symbol: 'M',
    component: 'The Atom (Design Body)',
    microcosm: 'The Body',
    keynote: 'I Am',
    chain: 'Being -> Matter -> Touch -> Sex -> Survival',
    stTypeAffinity: 'CONTAINS' as const,
  },
  DESIGN: {
    symbol: '♦',
    component: 'Design Crystal',
    microcosm: 'The Ego',
    keynote: 'I Design',
    chain: 'Design -> Structure -> Progress -> Smell -> Life -> Art',
    stTypeAffinity: 'CONTAINS' as const,
  },
  SPACE: {
    symbol: 'S',
    component: 'Personality Interplay (4 -> 5)',
    microcosm: 'Personality Presence',
    keynote: 'I Think',
    chain: 'Space -> Form -> Illusion -> Hearing -> Music -> Freedom',
    stTypeAffinity: 'EXPRESSES' as const,
  },
} as const;

/**
 * Black Book Planetary Conditioning Modifiers (Black Book p. 15 & p. 17: "The planets are the conditioners of the gates").
 * Weight reflects neutrino stream contribution (Sun produces ~70% per Black Book p. 10) and STType directional bias:
 * [FOLLOWS, CONTAINS, EXPRESSES, NEAR]
 */
export const BLACK_BOOK_PLANET_WEIGHTS: Record<
  string,
  { massFactor: number; stBias: [number, number, number, number]; keynote: string }
> = {
  Sun: { massFactor: 1.0, stBias: [1.15, 1.05, 1.2, 1.0], keynote: 'Vitality, Power, Will, Leadership (~70% Neutrino stream)' },
  Earth: { massFactor: 0.85, stBias: [1.0, 1.25, 0.95, 1.05], keynote: 'Fertility, Evolution, Design, Grounding Root' },
  Moon: { massFactor: 0.72, stBias: [1.2, 0.95, 1.0, 1.15], keynote: 'Feelings, Instincts, Change, Fast Transit Driver' },
  NorthNode: { massFactor: 0.65, stBias: [1.3, 0.9, 1.0, 1.1], keynote: 'Line of Geometry: Where you are going' },
  SouthNode: { massFactor: 0.65, stBias: [1.15, 1.15, 0.9, 1.0], keynote: 'Line of Geometry: Where you came from' },
  Mercury: { massFactor: 0.62, stBias: [1.05, 0.9, 1.35, 1.0], keynote: 'Mind, Awareness, Communication, Mental Life' },
  Venus: { massFactor: 0.58, stBias: [0.95, 1.0, 1.05, 1.3], keynote: 'Art, Aesthetics, Values, Relationships' },
  Mars: { massFactor: 0.6, stBias: [1.25, 1.0, 1.15, 0.95], keynote: 'Energy, Power, Desire, Assertion' },
  Jupiter: { massFactor: 0.58, stBias: [1.0, 1.2, 1.1, 1.15], keynote: 'Expansion, Opportunity, Law, Material' },
  Saturn: { massFactor: 0.64, stBias: [0.95, 1.3, 0.9, 0.85], keynote: 'Limitation, Restraint, Discipline, Focus' },
  Uranus: { massFactor: 0.52, stBias: [1.25, 0.85, 1.2, 1.1], keynote: 'Transition, Revolution, Instability, Invention' },
  Neptune: { massFactor: 0.5, stBias: [1.0, 0.9, 1.15, 1.25], keynote: 'Imagination, Mystery, Ambiguity, Dissolution' },
  Pluto: { massFactor: 0.56, stBias: [1.15, 1.2, 1.0, 1.05], keynote: 'Regeneration, Truth, Renewal, Unconscious Depth' },
};

