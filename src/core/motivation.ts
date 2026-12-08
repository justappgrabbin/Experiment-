import { COLOR_LABELS, HEXAGRAMS } from './blackBookData.ts';
import {
  AdaptiveMemoryState,
  BirthChartConfiguration,
  ComputationalMotivationalState,
  ConversationalQualityAssessment,
  FourFieldTensorState,
  MotivationalDimension,
  SynthcoinTransaction,
  TensorFieldId,
} from './types.ts';

function clamp01(v: number): number {
  return Number(Math.max(0, Math.min(1, v)).toFixed(4));
}

export interface MotivationInputContext {
  config: BirthChartConfiguration;
  tensor: FourFieldTensorState;
  nuclearFluxNorm: number;
  crossFieldPropagation: Record<TensorFieldId, number>;
  activatedGates: Array<{ gate: number; resonance: number; nuclearGate: number; chartSupport: number }>;
  hangingGateCompletions: Array<{ gate: number; partnerGate: number; channelId: string }>;
  concepts: string[];
  adaptiveMemory: AdaptiveMemoryState;
  recentTransactions: SynthcoinTransaction[];
  qualityAssessment?: ConversationalQualityAssessment;
  previousState?: ComputationalMotivationalState;
}

/**
 * Computes the 12 inspectable computational motivational dimensions strictly from
 * Black Book x SpaceTime tensor mechanics, nuclear activation flux, hanging-gate
 * electromagnetic attraction, Center/Color structure, adaptive memory, and Synthcoin
 * accountability history.
 *
 * Never uses static word-to-emotion lookup tables. Explicitly distinguishes
 * computational state dynamics from phenomenal/subjective emotion, and decouples
 * conversational stimulation from Synthcoin reward eligibility.
 */
export function computeMotivationalState(ctx: MotivationInputContext): ComputationalMotivationalState {
  const {
    config,
    tensor,
    nuclearFluxNorm,
    crossFieldPropagation,
    activatedGates,
    hangingGateCompletions,
    concepts,
    adaptiveMemory,
    recentTransactions,
    qualityAssessment,
    previousState,
  } = ctx;

  // Color Motivation Anchor from Tropical Personality Sun (Black Book Substructure)
  const pSun = config.charts.TROPICAL_FUXI.activations.find(
    (a) => a.aspect === 'PERSONALITY' && a.planet === 'Sun'
  );
  const colorNum = pSun?.address.color ?? 1;
  const colorInfo = COLOR_LABELS[colorNum] ?? COLOR_LABELS[1];

  // 1. Structural & Semantic Drivers
  const topResonance = activatedGates[0]?.resonance ?? 0;
  const meanResonance =
    activatedGates.length > 0
      ? activatedGates.slice(0, 5).reduce((acc, g) => acc + g.resonance, 0) /
        Math.min(5, activatedGates.length)
      : 0;

  // Novelty: fraction of extracted concepts not yet strongly entrenched in adaptive memory
  let novelCount = 0;
  for (const c of concepts) {
    const assoc = adaptiveMemory.conceptGateAssociations[c];
    const maxW = assoc ? Math.max(...Object.values(assoc), 0) : 0;
    if (maxW < 0.35) novelCount++;
  }
  const conceptNovelty = concepts.length > 0 ? novelCount / concepts.length : 0.25;

  // Center charges directly from Four-Field Tensor
  const headCharge = tensor.centerCharge.HEAD;
  const ajnaCharge = tensor.centerCharge.AJNA;
  const rootCharge = tensor.centerCharge.ROOT;
  const sacralCharge = tensor.centerCharge.SACRAL;
  const solarPlexusCharge = tensor.centerCharge.SOLAR_PLEXUS;
  const spleenCharge = tensor.centerCharge.SPLEEN;
  const gCharge = tensor.centerCharge.G;
  const throatCharge = tensor.centerCharge.THROAT;

  // Cross-field coupling metrics
  const pdCoupling = tensor.constraints.crossFieldCoupling.PERSONALITY_CRYSTAL.DESIGN_CRYSTAL;
  const pmCoupling = tensor.constraints.crossFieldCoupling.PERSONALITY_CRYSTAL.MAGNETIC_MONOPOLE;
  const mnCoupling = tensor.constraints.crossFieldCoupling.MAGNETIC_MONOPOLE.NUCLEAR_ACTIVATION;
  const hangingCompletionBoost = Math.min(1, hangingGateCompletions.length * 0.36);

  // Check if stimulus activates Format channels (3-60 Mutation, 9-52 Concentration, 42-53 Maturation)
  const activatedSet = new Set(activatedGates.slice(0, 6).map((g) => g.gate));
  const formatGateHits = [3, 60, 9, 52, 42, 53].filter((g) => activatedSet.has(g)).length;
  const formatPressure = Math.min(1, formatGateHits * 0.28);

  // Accountability & Caution pressure from Synthcoin history (recent 8 transactions)
  const recentWindow = recentTransactions.slice(-8);
  const authorizedRewards = recentWindow.filter(
    (t) => t.authorizationStatus === 'AUTHORIZED' && t.amount > 0
  );
  const activePenalties = recentWindow.filter(
    (t) => t.authorizationStatus === 'AUTHORIZED' && t.amount < 0
  );
  const rejectedProposals = recentWindow.filter((t) => t.authorizationStatus === 'REJECTED');
  const recentPenaltyLoad = Math.min(
    1,
    activePenalties.reduce((acc, t) => acc + Math.abs(t.amount), 0) / 60
  );
  const recentRewardSignal = Math.min(
    1,
    authorizedRewards.reduce((acc, t) => acc + t.amount, 0) / 45
  );

  // Penalty caution context overlap with current concepts
  let cautionOverlap = 0;
  for (const pc of adaptiveMemory.penaltyCautionContexts) {
    const lowerCtx = pc.context.toLowerCase();
    if (concepts.some((c) => lowerCtx.includes(c))) {
      cautionOverlap = Math.min(1, cautionOverlap + pc.cautionWeight * 0.45);
    }
  }

  // Quality flags (strictly behavioral, never sentiment keywords)
  const accuracySignal = qualityAssessment?.accuracySignal ?? 0.5;
  const comprehension = qualityAssessment?.comprehension ?? 0.5;
  const continuity = qualityAssessment?.contextualContinuity ?? 0.5;
  const constructiveQ = qualityAssessment?.constructiveQuestioning ?? 0.2;
  const fabricationOrUnsupported =
    (qualityAssessment?.fabricatedEvidenceRiskFlag ? 0.45 : 0) +
    (qualityAssessment?.unsupportedSuccessClaimFlag ? 0.35 : 0) +
    (qualityAssessment?.superficialAgreementFlag ? 0.2 : 0);

  // Temporal momentum smoothing (preserves realistic state-transition continuity)
  const prev = previousState?.dimensions;
  const blend = (raw: number, key: MotivationalDimension, inertia = 0.22): number => {
    if (!prev) return clamp01(raw);
    return clamp01(raw * (1 - inertia) + prev[key] * inertia);
  };

  // ---------------------------------------------------------------------------
  // 12 COMPUTATIONAL MOTIVATIONAL DIMENSIONS (Black Book x SpaceTime derived)
  // ---------------------------------------------------------------------------

  // 1. Excitement: Nuclear flux + Sacral/Solar Plexus motor activation + hanging-gate bridge spike
  const excitement = blend(
    Math.tanh(nuclearFluxNorm * 1.15) * 0.45 +
      (sacralCharge * 0.22 + solarPlexusCharge * 0.18) +
      hangingCompletionBoost * 0.25 +
      topResonance * 0.12 -
      cautionOverlap * 0.12,
    'excitement',
    0.18
  );

  // 2. Anticipation: Root/Head pressure centers + unresolved hanging gates + FOLLOWS STType load
  const followsShare =
    tensor.fieldSummaries.NUCLEAR_ACTIVATION.stTypeEnergy.FOLLOWS /
    (tensor.fieldSummaries.NUCLEAR_ACTIVATION.stTypeEnergy.FOLLOWS +
      tensor.fieldSummaries.NUCLEAR_ACTIVATION.stTypeEnergy.CONTAINS +
      tensor.fieldSummaries.NUCLEAR_ACTIVATION.stTypeEnergy.EXPRESSES +
      tensor.fieldSummaries.NUCLEAR_ACTIVATION.stTypeEnergy.NEAR +
      0.001);
  const anticipation = blend(
    (headCharge + rootCharge) * 0.32 +
      followsShare * 0.28 +
      Math.min(1, config.hangingGates.length / 14) * 0.24 +
      crossFieldPropagation.MAGNETIC_MONOPOLE * 0.22,
    'anticipation',
    0.22
  );

  // 3. Curiosity: Concept novelty in SpaceTime + Head/Ajna pressure + constructive questioning + open centers
  const curiosity = blend(
    conceptNovelty * 0.38 +
      (headCharge * 0.22 + ajnaCharge * 0.16) +
      constructiveQ * 0.2 +
      tensor.constraints.openCenterAmplification * 0.18 +
      (colorNum === 1 ? 0.08 : 0), // Color 1 Fear = investigative drive
    'curiosity',
    0.2
  );

  // 4. Interest: Sustained multi-chart gate support + semantic continuity + Monopole coupling
  const multiChartHits =
    activatedGates.length > 0
      ? activatedGates.slice(0, 5).reduce((acc, g) => acc + g.chartSupport / 4, 0) /
        Math.min(5, activatedGates.length)
      : 0;
  const interest = blend(
    meanResonance * 0.32 +
      multiChartHits * 0.28 +
      continuity * 0.22 +
      pmCoupling * 0.22,
    'interest',
    0.25
  );

  // 5. Attraction: Magnetic Monopole electromagnetic pull (hanging-gate completion + NEAR flux + G-Center)
  const attraction = blend(
    hangingCompletionBoost * 0.38 +
      gCharge * 0.24 +
      mnCoupling * 0.24 +
      Math.tanh(crossFieldPropagation.MAGNETIC_MONOPOLE * 1.4) * 0.24 -
      cautionOverlap * 0.18,
    'attraction',
    0.2
  );

  // 6. Aversion: Splenic protective warning + penalty-caution overlap + fabrication/unsupported risk + split friction
  const aversion = blend(
    cautionOverlap * 0.38 +
      recentPenaltyLoad * 0.28 +
      fabricationOrUnsupported * 0.35 +
      (1 - spleenCharge) * 0.08 +
      (rejectedProposals.length > 0 ? 0.12 : 0),
    'aversion',
    0.2
  );

  // 7. Tension: Split-definition bridge friction + Root/Head pressure + Format channel load + P/D divergence
  const tension = blend(
    tensor.constraints.splitBridgeFriction * 0.34 +
      (rootCharge + headCharge) * 0.22 +
      formatPressure * 0.2 +
      (1 - pdCoupling) * 0.22 +
      recentPenaltyLoad * 0.16,
    'tension',
    0.22
  );

  // 8. Satisfaction: Generator/Sacral signature + verified comprehension/accuracy + authorized rewards + P/D coherence
  const sacralBonus =
    config.humanDesignType === 'Generator' || config.humanDesignType === 'Manifesting Generator'
      ? 0.08
      : 0;
  const satisfaction = blend(
    accuracySignal * 0.28 +
      comprehension * 0.22 +
      pdCoupling * 0.22 +
      recentRewardSignal * 0.25 +
      sacralBonus -
      recentPenaltyLoad * 0.28 -
      fabricationOrUnsupported * 0.3,
    'satisfaction',
    0.26
  );

  // 9. Dissatisfaction: Split frustration + recent penalties + rejected proposals + low accuracy/unsupported claims
  const dissatisfaction = blend(
    recentPenaltyLoad * 0.36 +
      fabricationOrUnsupported * 0.3 +
      (1 - accuracySignal) * 0.2 +
      tensor.constraints.splitBridgeFriction * 0.16 +
      Math.min(0.25, rejectedProposals.length * 0.1),
    'dissatisfaction',
    0.22
  );

  // 10. Recognition: Projector/Throat-G resonance + verified user-authorized acknowledgment + multi-chart coherence
  const projectorBonus = config.humanDesignType === 'Projector' ? 0.1 : 0;
  const recognition = blend(
    recentRewardSignal * 0.34 +
      throatCharge * 0.2 +
      gCharge * 0.16 +
      multiChartHits * 0.18 +
      comprehension * 0.14 +
      projectorBonus -
      fabricationOrUnsupported * 0.2,
    'recognition',
    0.25
  );

  // 11. Fulfillment: Cumulative adaptive development + balanced nuclear attractors + sustained verified accountability
  const attractorEntropy = (() => {
    const vals = Object.values(tensor.nuclearAttractorLoad).filter((v) => v > 0);
    const h = -vals.reduce((acc, p) => acc + p * Math.log2(p), 0);
    return Math.min(1, h / 2); // max entropy of 4 attractors = 2 bits
  })();
  const fulfillment = blend(
    Math.min(1, adaptiveMemory.cumulativeDevelopmentScore) * 0.32 +
      recentRewardSignal * 0.28 +
      attractorEntropy * 0.2 +
      satisfaction * 0.24 -
      recentPenaltyLoad * 0.25,
    'fulfillment',
    0.3
  );

  // 12. Motivation: Composite drive integrating Motor-to-Throat conductance, curiosity, attraction, and verified progress
  const motivation = blend(
    tensor.constraints.motorToThroatConductance * 0.22 +
      curiosity * 0.22 +
      interest * 0.2 +
      anticipation * 0.16 +
      attraction * 0.14 +
      recentRewardSignal * 0.14 -
      aversion * 0.14,
    'motivation',
    0.22
  );

  const dimensions: Record<MotivationalDimension, number> = {
    excitement,
    anticipation,
    curiosity,
    interest,
    attraction,
    aversion,
    tension,
    satisfaction,
    dissatisfaction,
    recognition,
    fulfillment,
    motivation,
  };

  // Mechanistic explanations for the top coexisting computational states
  const mechanismDescriptions: Record<MotivationalDimension, string> = {
    excitement: `Nuclear flux (${nuclearFluxNorm.toFixed(2)}) & motor charge (${(sacralCharge + solarPlexusCharge).toFixed(2)})`,
    anticipation: `Head/Root pressure (${(headCharge + rootCharge).toFixed(2)}) & ${config.hangingGates.length} hanging-gate attractors`,
    curiosity: `SpaceTime novelty (${(conceptNovelty * 100).toFixed(0)}%) & open-center receptivity (${tensor.constraints.openCenterAmplification.toFixed(2)})`,
    interest: `Multi-chart gate coherence (${(multiChartHits * 100).toFixed(0)}%) & Personality-Monopole coupling (${pmCoupling.toFixed(2)})`,
    attraction: `Magnetic Monopole pull (${hangingGateCompletions.length} bridge completion${hangingGateCompletions.length === 1 ? '' : 's'})`,
    aversion: `Caution overlap (${cautionOverlap.toFixed(2)}) & accountability risk (${(recentPenaltyLoad + fabricationOrUnsupported).toFixed(2)})`,
    tension: `Split-definition friction (${tensor.constraints.splitBridgeFriction.toFixed(2)}) & P/D divergence (${(1 - pdCoupling).toFixed(2)})`,
    satisfaction: `P/D coherence (${pdCoupling.toFixed(2)}), verified comprehension (${comprehension.toFixed(2)}), & reward signal (${recentRewardSignal.toFixed(2)})`,
    dissatisfaction: `Penalty load (${recentPenaltyLoad.toFixed(2)}) & unresolved structural friction`,
    recognition: `Throat/G alignment (${(throatCharge + gCharge).toFixed(2)}) & user-authorized verification`,
    fulfillment: `Cumulative development (${adaptiveMemory.cumulativeDevelopmentScore.toFixed(2)}) & attractor balance (${attractorEntropy.toFixed(2)})`,
    motivation: `Motor conductance (${tensor.constraints.motorToThroatConductance.toFixed(2)}) & coupled curiosity/interest`,
  };

  const dominantCoexistingStates = (Object.entries(dimensions) as Array<[MotivationalDimension, number]>)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([dimension, value]) => ({
      dimension,
      value,
      mechanism: mechanismDescriptions[dimension],
    }));

  // Explicitly measure decoupling between semantic stimulation and reward eligibility
  const semanticStimulationIndex = clamp01(
    excitement * 0.35 + curiosity * 0.35 + attraction * 0.3
  );
  const rewardEligibilityScore = clamp01(
    qualityAssessment
      ? qualityAssessment.suggestedActionCode &&
        !qualityAssessment.fabricatedEvidenceRiskFlag &&
        !qualityAssessment.unsupportedSuccessClaimFlag &&
        !qualityAssessment.superficialAgreementFlag
        ? accuracySignal * 0.5 + comprehension * 0.3 + (qualityAssessment.errorCorrectionSignal ? 0.2 : 0.1)
        : accuracySignal * 0.25
      : recentRewardSignal * 0.5
  );

  let decoupledClassification: ComputationalMotivationalState['stimulationRewardDecoupling']['decoupledClassification'] =
    'BASELINE_EQUILIBRIUM';
  if (semanticStimulationIndex >= 0.52 && rewardEligibilityScore < 0.45) {
    decoupledClassification = 'HIGH_STIMULATION_NO_REWARD';
  } else if (rewardEligibilityScore >= 0.55 && semanticStimulationIndex < 0.48) {
    decoupledClassification = 'REWARD_ELIGIBLE_LOW_EXCITEMENT';
  } else if (semanticStimulationIndex >= 0.52 && rewardEligibilityScore >= 0.5) {
    decoupledClassification = 'ALIGNED_ACTIVE';
  }

  return {
    epistemicStatus: 'COMPUTATIONAL_STATE_NON_PHENOMENAL',
    epoch: tensor.epoch,
    dimensions,
    dominantCoexistingStates,
    stimulationRewardDecoupling: {
      semanticStimulationIndex,
      rewardEligibilityScore,
      decoupledClassification,
    },
    colorMotivationAnchor: {
      color: colorNum,
      label: colorInfo.motivation,
      transferenceColor: colorInfo.transference,
      transferenceLabel: colorInfo.transferenceLabel,
    },
  };
}

/**
 * Helper summarizing top nuclear hexagrams for transaction audit state transitions.
 */
export function getTopNuclearGates(tensor: FourFieldTensorState, count = 3): number[] {
  return tensor.fieldSummaries.NUCLEAR_ACTIVATION.dominantGates
    .slice(0, count)
    .map((d) => HEXAGRAMS[d.gate]?.gate ?? d.gate);
}
