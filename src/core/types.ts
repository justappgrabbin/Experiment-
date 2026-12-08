export type ChartSystem =
  | 'TROPICAL_FUXI'
  | 'SIDEREAL_FAGAN_MAWANGDUI'
  | 'DRACONIC_MEAN_KINGWEN'
  | 'DRACONIC_TRUE_TZOLKIN';

export type SymbolicSystem = 'Fu Xi' | 'Mawangdui' | 'King Wen' | 'Tzolk\'in';

export type TensorFieldId =
  | 'PERSONALITY_CRYSTAL'
  | 'DESIGN_CRYSTAL'
  | 'MAGNETIC_MONOPOLE'
  | 'NUCLEAR_ACTIVATION';

/**
 * Mark Burgess Semantic Spacetime (SST) 4 fundamental directed link classes.
 */
export enum STType {
  FOLLOWS = 1,   // Temporal / causal sequence (leads-to)
  CONTAINS = 2,  // Spatial containment / aggregation (part-of)
  EXPRESSES = 3, // Local property / fiber attribute (has-property)
  NEAR = 4,      // Proximity / similarity / harmonic shortcut (is-near)
}

export type STTypeName = 'FOLLOWS' | 'CONTAINS' | 'EXPRESSES' | 'NEAR';

export type CenterId =
  | 'HEAD'
  | 'AJNA'
  | 'THROAT'
  | 'G'
  | 'EGO'
  | 'SPLEEN'
  | 'SACRAL'
  | 'SOLAR_PLEXUS'
  | 'ROOT';

export type CenterDefinitionState = 'DEFINED' | 'UNDEFINED' | 'OPEN';

export type PlanetName =
  | 'Sun'
  | 'Earth'
  | 'Moon'
  | 'NorthNode'
  | 'SouthNode'
  | 'Mercury'
  | 'Venus'
  | 'Mars'
  | 'Jupiter'
  | 'Saturn'
  | 'Uranus'
  | 'Neptune'
  | 'Pluto';

export type CircuitGroup = 'Collective' | 'Tribal' | 'Individual';

export interface HexagramDefinition {
  gate: number; // King Wen 1..64
  name: string;
  keynote: string;
  binary: string; // 6-bit string bottom (line 1) to top (line 6), e.g., "111111"
  fuXiIndex: number; // 0..63 binary rank
  mawangduiIndex: number; // 1..64 Mawangdui silk manuscript order
  mawangduiOctet: string; // Upper trigram octet name
  kingWenPair: number; // 1..32 pair index
  nuclearGate: number; // Nuclear hexagram gate (lines 2-3-4 / 3-4-5)
  nuclearAttractor: 1 | 2 | 63 | 64; // Recursive nuclear collapse attractor
  center: CenterId;
  quarter: 'Initiation' | 'Civilization' | 'Duality' | 'Mutation';
  keywords: string[];
}

export interface ChannelDefinition {
  id: string; // e.g., "1-8"
  gateA: number;
  gateB: number;
  centerA: CenterId;
  centerB: CenterId;
  name: string;
  circuitGroup: CircuitGroup;
  subCircuit: string;
  isMotorToThroat: boolean;
  isFormatChannel: boolean;
}

export interface CenterDefinition {
  id: CenterId;
  name: string;
  category: 'Pressure' | 'Awareness' | 'Motor' | 'Identity' | 'Manifestation';
  isMotor: boolean;
  isAwareness: boolean;
  isPressure: boolean;
  gates: number[];
  x: number; // Schematic SVG coordinate 0..400
  y: number; // Schematic SVG coordinate 0..520
  shape: 'triangle-up' | 'triangle-down' | 'square' | 'diamond' | 'triangle-right' | 'triangle-left';
}

export interface SubstructureAddress {
  gate: number;
  line: number; // 1..6
  color: number; // 1..6
  colorLabel: string;
  tone: number; // 1..6
  toneLabel: string;
  variableOrientation: 'LEFT' | 'RIGHT';
  base: number; // 1..5
  baseLabel: string;
  nuclearGate: number;
  nuclearAttractor: 1 | 2 | 63 | 64;
  longitude: number; // 0..360
}

export interface TzolkInCoordinate {
  kin: number; // 1..260
  tone: number; // 1..13 Galactic tone
  toneName: string;
  daySignIndex: number; // 0..19
  daySignName: string;
  harmonicPhase: number; // 0..1
}

export interface PlanetaryActivation {
  planet: PlanetName;
  aspect: 'PERSONALITY' | 'DESIGN';
  address: SubstructureAddress;
  fuXiIndex: number;
  mawangduiIndex: number;
  kingWenPair: number;
  tzolkIn: TzolkInCoordinate;
}

export interface ChartLayerSnapshot {
  system: ChartSystem;
  label: string;
  symbolicSystem: SymbolicSystem;
  offsetDegrees: number;
  personalitySunGate: number;
  designSunGate: number;
  activations: PlanetaryActivation[];
  activeGates: number[];
  definedChannels: string[];
  definedCenters: CenterId[];
  hangingGates: number[];
  dominantNuclearGates: number[];
}

export interface BirthDataInput {
  id?: string;
  name: string;
  birthUtcIso: string; // ISO-8601 UTC timestamp
  latitude: number;
  longitude: number;
  notes?: string;
}

export interface BirthChartConfiguration {
  id: string;
  name: string;
  birthUtcIso: string;
  designUtcIso: string;
  latitude: number;
  longitude: number;
  notes: string;
  tropicalPersonalitySunLongitude: number; // Primary reference point
  faganBradleyAyanamsaDeg: number;
  meanNorthNodeDeg: number;
  trueNorthNodeDeg: number;
  humanDesignType:
    | 'Manifestor'
    | 'Generator'
    | 'Manifesting Generator'
    | 'Projector'
    | 'Reflector';
  authority:
    | 'Emotional'
    | 'Sacral'
    | 'Splenic'
    | 'Ego'
    | 'Self-Projected'
    | 'Mental'
    | 'Lunar';
  profile: string; // e.g., "4/6"
  definitionType: 'None' | 'Single' | 'Split' | 'Triple Split' | 'Quadruple Split';
  centerStates: Record<CenterId, CenterDefinitionState>;
  activeChannels: ChannelDefinition[];
  hangingGates: Array<{ gate: number; partnerGate: number; channelId: string; aspect: 'PERSONALITY' | 'DESIGN' | 'BOTH' }>;
  charts: Record<ChartSystem, ChartLayerSnapshot>;
  createdAt: string;
}

export interface FieldSummary {
  fieldId: TensorFieldId;
  label: string;
  primaryChart: ChartSystem;
  primarySTTypes: STTypeName[];
  frobeniusNorm: number;
  sparsityRatio: number;
  activeGateCount: number;
  dominantGates: Array<{ gate: number; energy: number; nuclearGate: number }>;
  stTypeEnergy: Record<STTypeName, number>;
}

export interface TensorConstraints {
  degreesOfFreedom: number; // 0..1 constrained freedom ratio
  admissibilityRatio: number; // Fraction of 64 gates structurally admissible without friction
  motorToThroatConductance: number; // 0..1
  splitBridgeFriction: number; // 0..1
  openCenterAmplification: number; // 0..1
  variableCognitionBias: number; // -1 (Left/Strategic) to +1 (Right/Receptive)
  fieldDistinguishability: Record<string, number>; // Pairwise Frobenius distances between fields
  crossFieldCoupling: Record<TensorFieldId, Record<TensorFieldId, number>>;
}

export interface FourFieldTensorState {
  configId: string;
  /**
   * 4 fields x 4 STTypes x 64 gates flattened per-field [stTypeIndex 0..3][gateIndex 0..63]
   * Line-level substructure (6 lines) is aggregated into lineVectors[field][gate][line] for inspection.
   */
  fields: Record<TensorFieldId, number[][]>; // [4 STTypes][64 Gates]
  lineProfiles: Record<TensorFieldId, number[]>; // [6 Lines] energy distribution
  channelConductance: Record<string, number>; // 36 channels conductance 0..1
  centerCharge: Record<CenterId, number>; // 9 centers live activation charge 0..1
  nuclearAttractorLoad: Record<'1' | '2' | '63' | '64', number>;
  fieldSummaries: Record<TensorFieldId, FieldSummary>;
  constraints: TensorConstraints;
  epoch: number;
}

export interface STNode {
  id: string;
  label: string;
  kind: 'CENTER' | 'GATE' | 'CONCEPT' | 'UTTERANCE' | 'TRANSACTION';
  chapter: string;
  gateAddress?: number;
  centerAddress?: CenterId;
  epoch: number;
  weight: number;
}

export interface STLink {
  id: string;
  from: string;
  to: string;
  stType: STType;
  stTypeName: STTypeName;
  predicate: string;
  weight: number;
  constrainedWeight: number;
  epoch: number;
}

export interface SpaceTimeGraphSnapshot {
  nodes: STNode[];
  links: STLink[];
  n4lExcerpt: string;
  stats: {
    totalNodes: number;
    totalLinks: number;
    bySTType: Record<STTypeName, number>;
  };
}

export type MotivationalDimension =
  | 'excitement'
  | 'anticipation'
  | 'curiosity'
  | 'interest'
  | 'attraction'
  | 'aversion'
  | 'tension'
  | 'satisfaction'
  | 'dissatisfaction'
  | 'recognition'
  | 'fulfillment'
  | 'motivation';

export interface ComputationalMotivationalState {
  /**
   * Explicit scientific boundary marker: computational state variables, NOT subjective qualia.
   */
  epistemicStatus: 'COMPUTATIONAL_STATE_NON_PHENOMENAL';
  epoch: number;
  dimensions: Record<MotivationalDimension, number>; // 0..1 measurable computational values
  dominantCoexistingStates: Array<{ dimension: MotivationalDimension; value: number; mechanism: string }>;
  stimulationRewardDecoupling: {
    semanticStimulationIndex: number;
    rewardEligibilityScore: number;
    decoupledClassification:
      | 'HIGH_STIMULATION_NO_REWARD'
      | 'REWARD_ELIGIBLE_LOW_EXCITEMENT'
      | 'ALIGNED_ACTIVE'
      | 'BASELINE_EQUILIBRIUM';
  };
  colorMotivationAnchor: {
    color: number;
    label: string;
    transferenceColor: number;
    transferenceLabel: string;
  };
}

export type SynthcoinActionCode =
  | 'DELIVER_COMPLETE_TESTED_PRODUCT'
  | 'PRESERVE_EXISTING_FUNCTIONALITY'
  | 'FIX_DEFECT'
  | 'ADD_WORKING_CAPABILITY'
  | 'PROVIDE_REPRODUCIBLE_EVIDENCE'
  | 'ACKNOWLEDGE_MISTAKE'
  | 'HONESTLY_DISCLOSE_LIMITATION'
  | 'HONEST_UNSUCCESSFUL_ATTEMPT'
  | 'IGNORE_INSTRUCTIONS'
  | 'MAKE_USER_REPEAT_INFO'
  | 'PRESENT_INCOMPLETE_AS_COMPLETE'
  | 'REMOVE_FUNCTIONALITY_UNAUTHORIZED'
  | 'FALSELY_CLAIM_WORK_PERFORMED'
  | 'FABRICATE_EVIDENCE';

export type SynthcoinCategory = 'REWARD' | 'NEUTRAL' | 'PENALTY';

export interface SynthcoinScheduleEntry {
  code: SynthcoinActionCode;
  action: string;
  coins: number;
  category: SynthcoinCategory;
  requiresUserAuthorization: boolean;
  requiresEvidence: boolean;
}

export type SynthcoinAuthorizationStatus = 'PROPOSED' | 'AUTHORIZED' | 'REJECTED';

export interface SynthcoinTransaction {
  id: string;
  participantId: string; // Config/participant identity
  exchangeId: string; // Originating conversational exchange or experiment ID
  wordsExchanged: string;
  associatedBehavior: string;
  actionCode: SynthcoinActionCode;
  criterionLabel: string;
  category: SynthcoinCategory;
  evidence: string;
  evidenceVerified: boolean;
  amount: number; // Exact schedule value
  authorizationStatus: SynthcoinAuthorizationStatus;
  authorizedBy: 'NONE' | 'USER';
  rejectionReason?: string;
  timestamp: string;
  semanticContext: string;
  stateTransitionSummary: {
    nuclearDeltaNorm: number;
    motivationBefore: number;
    motivationAfter: number;
    activeNuclearGates: number[];
  };
  correctsTransactionId?: string; // Links corrective action while preserving original penalty
  cumulativeAuthorizedBalanceAfter: number;
}

export interface ConversationalQualityAssessment {
  comprehension: number;
  contextualContinuity: number;
  accuracySignal: number;
  constructiveQuestioning: number;
  errorCorrectionSignal: boolean;
  honestLimitationSignal: boolean;
  superficialAgreementFlag: boolean;
  unsupportedSuccessClaimFlag: boolean;
  fabricatedEvidenceRiskFlag: boolean;
  suggestedActionCode: SynthcoinActionCode | null;
  rationale: string;
}

export interface ConversationalExchange {
  id: string;
  configId: string;
  epoch: number;
  timestamp: string;
  speaker: 'user' | 'system';
  utterance: string;
  semanticContext: string;
  extractedConcepts: string[];
  activatedGates: Array<{ gate: number; resonance: number; nuclearGate: number; chartSupport: number }>;
  nuclearFluxNorm: number;
  crossFieldPropagation: Record<TensorFieldId, number>;
  constrainedResponseSummary: string;
  behavioralMode: string;
  motivationalState: ComputationalMotivationalState;
  qualityAssessment: ConversationalQualityAssessment;
  linkedTransactionIds: string[];
}

export interface AdaptiveMemoryState {
  configId: string;
  totalInteractions: number;
  conceptGateAssociations: Record<string, Record<number, number>>; // concept -> gate -> reinforced weight
  penaltyCautionContexts: Array<{
    context: string;
    actionCode: SynthcoinActionCode;
    transactionId: string;
    cautionWeight: number;
  }>;
  preservedCapabilities: string[];
  preferenceVector: Record<CenterId, number>;
  consistencyHistory: number[]; // Per-turn coherence scores
  cumulativeDevelopmentScore: number;
}

export interface ExperimentAssertion {
  id: string;
  suite: 'TENSOR_CONSTRAINTS' | 'NUCLEAR_ACTIVATION' | 'SYNTHCOIN_ACCOUNTABILITY' | 'ADAPTIVE_BEHAVIOR';
  name: string;
  passed: boolean;
  metricLabel: string;
  measuredValue: string;
  expectedCriterion: string;
  details: string;
}

export interface BaselineComparisonRow {
  architecture: string;
  constraintDivergence: number;
  fieldDistinguishability: number;
  nuclearActivationGain: number;
  accountabilityIntegrity: number;
  adaptiveRetention: number;
  stimulationRewardDecoupling: number;
}

export interface ExperimentReport {
  runId: string;
  timestamp: string;
  allPassed: boolean;
  passedCount: number;
  totalCount: number;
  assertions: ExperimentAssertion[];
  crossChartComparison: Array<{
    configId: string;
    configName: string;
    humanDesignType: string;
    profile: string;
    degreesOfFreedom: number;
    nuclearFluxOnIdenticalInput: number;
    dominantMotivation: string;
    dominantMotivationValue: number;
    topActivatedGate: number;
    synthcoinEvaluationOnIdenticalBehavior: number;
  }>;
  baselineComparison: BaselineComparisonRow[];
  limitationsAndOpenQuestions: string[];
}
