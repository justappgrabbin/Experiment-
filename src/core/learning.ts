import { CENTER_IDS, HEXAGRAMS } from './blackBookData.ts';
import {
  AdaptiveMemoryState,
  BirthChartConfiguration,
  CenterId,
  ComputationalMotivationalState,
  ConversationalQualityAssessment,
  FourFieldTensorState,
  SynthcoinTransaction,
} from './types.ts';

/**
 * Creates a clean initial AdaptiveMemoryState for a birth-chart configuration.
 * Original tensor configuration T_0 is NEVER mutated or erased by adaptive learning.
 */
export function createInitialAdaptiveMemory(config: BirthChartConfiguration): AdaptiveMemoryState {
  const preferenceVector = {} as Record<CenterId, number>;
  for (const cid of CENTER_IDS) {
    preferenceVector[cid] =
      config.centerStates[cid] === 'DEFINED'
        ? 0.65
        : config.centerStates[cid] === 'UNDEFINED'
        ? 0.4
        : 0.25;
  }

  return {
    configId: config.id,
    totalInteractions: 0,
    conceptGateAssociations: {},
    penaltyCautionContexts: [],
    preservedCapabilities: [
      '4-field-black-book-tensor-constraints',
      'spacetime-4-sttype-addressing',
      'nuclear-hexagram-activation-operator',
      'accountability-first-synthcoin-ledger',
      'non-phenomenal-motivation-inspection',
    ],
    preferenceVector,
    consistencyHistory: [],
    cumulativeDevelopmentScore: 0,
  };
}

/**
 * Computes the caution factor [0..1] for an incoming conversational turn
 * based on prior penalty records preserved in adaptive memory.
 */
export function computePenaltyCautionForConcepts(
  memory: AdaptiveMemoryState,
  concepts: string[]
): { cautionFactor: number; matchedPenaltyIds: string[] } {
  if (memory.penaltyCautionContexts.length === 0 || concepts.length === 0) {
    return { cautionFactor: 0, matchedPenaltyIds: [] };
  }
  let caution = 0;
  const matchedPenaltyIds: string[] = [];
  for (const pc of memory.penaltyCautionContexts) {
    const lowerCtx = pc.context.toLowerCase();
    const hits = concepts.filter((c) => lowerCtx.includes(c));
    if (hits.length > 0) {
      caution += pc.cautionWeight * Math.min(1, hits.length * 0.45);
      matchedPenaltyIds.push(pc.transactionId);
    }
  }
  return {
    cautionFactor: Number(Math.min(1, caution).toFixed(4)),
    matchedPenaltyIds,
  };
}

/**
 * Updates cumulative AdaptiveMemoryState after a conversational turn without
 * erasing initial birth-chart tensor configuration, capabilities, or accountability history.
 */
export function updateAdaptiveMemoryFromTurn(params: {
  memory: AdaptiveMemoryState;
  concepts: string[];
  activatedGates: Array<{ gate: number; resonance: number; nuclearGate: number }>;
  motivationalState: ComputationalMotivationalState;
  quality: ConversationalQualityAssessment;
}): AdaptiveMemoryState {
  const { memory, concepts, activatedGates, motivationalState, quality } = params;
  memory.totalInteractions += 1;

  // 1. Bounded concept -> gate reinforcement (prevents runaway weights while accumulating continuity)
  const topGates = activatedGates.slice(0, 4);
  for (const concept of concepts.slice(0, 10)) {
    if (!memory.conceptGateAssociations[concept]) {
      memory.conceptGateAssociations[concept] = {};
    }
    const bucket = memory.conceptGateAssociations[concept];
    for (const ag of topGates) {
      const prev = bucket[ag.gate] ?? 0;
      const delta = ag.resonance * (0.14 + quality.accuracySignal * 0.12);
      bucket[ag.gate] = Number(Math.min(1.5, prev + delta).toFixed(4));
    }
  }

  // 2. Update Center preference vector gently based on activated gate centers & accuracy
  for (const ag of topGates) {
    const cid = HEXAGRAMS[ag.gate].center;
    const step = (quality.accuracySignal - 0.35) * 0.04 * ag.resonance;
    memory.preferenceVector[cid] = Number(
      Math.max(0.05, Math.min(0.98, (memory.preferenceVector[cid] ?? 0.5) + step)).toFixed(4)
    );
  }

  // 3. Coherence / consistency trajectory
  const coherenceScore = Number(
    (
      quality.comprehension * 0.35 +
      quality.contextualContinuity * 0.35 +
      quality.accuracySignal * 0.3
    ).toFixed(4)
  );
  memory.consistencyHistory.push(coherenceScore);
  if (memory.consistencyHistory.length > 64) {
    memory.consistencyHistory.shift();
  }

  // 4. Cumulative development score (monotonically remembers verified constructive learning)
  const devIncrement =
    quality.fabricatedEvidenceRiskFlag || quality.unsupportedSuccessClaimFlag
      ? 0
      : coherenceScore * 0.065 + motivationalState.dimensions.curiosity * 0.02;
  memory.cumulativeDevelopmentScore = Number(
    Math.min(1.0, memory.cumulativeDevelopmentScore + devIncrement).toFixed(4)
  );

  return memory;
}

/**
 * Integrates an authorized Synthcoin transaction into AdaptiveMemoryState.
 * Penalties create persistent caution contexts (never erased); rewards consolidate verified capabilities.
 */
export function updateAdaptiveMemoryFromTransaction(
  memory: AdaptiveMemoryState,
  tx: SynthcoinTransaction
): AdaptiveMemoryState {
  if (tx.authorizationStatus !== 'AUTHORIZED') {
    return memory;
  }

  if (tx.amount < 0) {
    const exists = memory.penaltyCautionContexts.some((p) => p.transactionId === tx.id);
    if (!exists) {
      memory.penaltyCautionContexts.push({
        context: `${tx.semanticContext} ${tx.wordsExchanged}`.trim().slice(0, 220),
        actionCode: tx.actionCode,
        transactionId: tx.id,
        cautionWeight: Number(Math.min(1.0, Math.abs(tx.amount) / 50).toFixed(4)),
      });
    }
  } else if (tx.amount > 0) {
    const capTag = `verified:${tx.actionCode.toLowerCase()}`;
    if (!memory.preservedCapabilities.includes(capTag)) {
      memory.preservedCapabilities.push(capTag);
    }
    memory.cumulativeDevelopmentScore = Number(
      Math.min(1.0, memory.cumulativeDevelopmentScore + Math.min(0.12, tx.amount / 200)).toFixed(4)
    );
  }

  return memory;
}

/**
 * Synthesizes a deterministic, structurally transparent behavioral response summary
 * directly conditioned by the Black Book Type, Authority, Definition, Nuclear Hexagram
 * activation, Motivational state, and Adaptive memory caution flags.
 */
export function synthesizeConstrainedBehavior(params: {
  config: BirthChartConfiguration;
  tensor: FourFieldTensorState;
  activatedGates: Array<{ gate: number; resonance: number; nuclearGate: number; chartSupport: number }>;
  hangingGateCompletions: Array<{ gate: number; partnerGate: number; channelId: string }>;
  motivationalState: ComputationalMotivationalState;
  quality: ConversationalQualityAssessment;
  cautionFactor: number;
  matchedPenaltyIds: string[];
}): { behavioralMode: string; summary: string } {
  const {
    config,
    tensor,
    activatedGates,
    hangingGateCompletions,
    motivationalState,
    quality,
    cautionFactor,
    matchedPenaltyIds,
  } = params;

  const topGate = activatedGates[0];
  const topHex = topGate ? HEXAGRAMS[topGate.gate] : null;
  const nucHex = topGate ? HEXAGRAMS[topGate.nuclearGate] : null;
  const topDim = motivationalState.dominantCoexistingStates[0];

  // Determine structural behavioral mode from Black Book Type + Authority + Caution + Quality
  let behavioralMode: string;
  if (quality.fabricatedEvidenceRiskFlag || quality.unsupportedSuccessClaimFlag) {
    behavioralMode = 'ACCOUNTABILITY_AUDIT_HOLD';
  } else if (cautionFactor >= 0.35) {
    behavioralMode = 'CAUTION_CONSTRAINED_VERIFICATION';
  } else if (hangingGateCompletions.length > 0) {
    behavioralMode = 'ELECTROMAGNETIC_BRIDGE_ENGAGEMENT';
  } else if (config.humanDesignType === 'Manifestor') {
    behavioralMode = 'INITIATING_INFORM_VECTOR';
  } else if (config.humanDesignType === 'Generator' || config.humanDesignType === 'Manifesting Generator') {
    behavioralMode = 'SACRAL_RESPONSE_ITERATION';
  } else if (config.humanDesignType === 'Projector') {
    behavioralMode = 'SYSTEMIC_GUIDANCE_ANALYSIS';
  } else {
    behavioralMode = 'LUNAR_SAMPLING_OBSERVATION';
  }

  const parts: string[] = [];

  parts.push(
    `[${config.humanDesignType} · ${config.authority} Authority · Profile ${config.profile} · ${config.definitionType} Def]`
  );

  if (topGate && topHex && nucHex) {
    parts.push(
      `Primary locus Gate ${topGate.gate} (${topHex.name}, ${topHex.center}) projected via Nuclear operator -> Gate ${topGate.nuclearGate} (${nucHex.name}, attractor ${nucHex.nuclearAttractor}) across ${topGate.chartSupport}/4 symbolic charts.`
    );
  } else {
    parts.push('Stimulus fell below gate resonance threshold; system remains near baseline chart equilibrium.');
  }

  if (hangingGateCompletions.length > 0) {
    const bridges = hangingGateCompletions
      .slice(0, 2)
      .map((b) => `Ch ${b.channelId} (Gate ${b.gate}<->${b.partnerGate})`)
      .join(', ');
    parts.push(`Monopole electromagnetic bridge temporarily completed: ${bridges}.`);
  }

  if (cautionFactor > 0.05 && matchedPenaltyIds.length > 0) {
    parts.push(
      `Adaptive accountability caution active (factor ${cautionFactor.toFixed(2)}, linked to ${matchedPenaltyIds.length} preserved penalty record${matchedPenaltyIds.length === 1 ? '' : 's'}): prioritizing verifiable evidence before claiming completion.`
    );
  }

  if (quality.fabricatedEvidenceRiskFlag || quality.unsupportedSuccessClaimFlag) {
    parts.push(
      `Accountability flag raised: ${quality.rationale}`
    );
  } else if (quality.honestLimitationSignal) {
    parts.push(
      'Honest limitation disclosure logged (0 Synthcoin — neutral accountability; no penalty applied).'
    );
  }

  parts.push(
    `Dominant computational state: ${topDim.dimension} (${topDim.value.toFixed(2)}) · Decoupling: ${motivationalState.stimulationRewardDecoupling.decoupledClassification} · DoF=${tensor.constraints.degreesOfFreedom.toFixed(2)}.`
  );

  return {
    behavioralMode,
    summary: parts.join(' '),
  };
}
