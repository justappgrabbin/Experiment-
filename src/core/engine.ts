import fs from 'fs';
import path from 'path';
import { computeBirthChartConfiguration, DEFAULT_BIRTH_INPUTS } from './ephemeris.ts';
import {
  computePenaltyCautionForConcepts,
  createInitialAdaptiveMemory,
  synthesizeConstrainedBehavior,
  updateAdaptiveMemoryFromTransaction,
  updateAdaptiveMemoryFromTurn,
} from './learning.ts';
import { computeMotivationalState, getTopNuclearGates } from './motivation.ts';
import { SemanticSpaceTimeGraph } from './spacetime.ts';
import {
  assessConversationalQuality,
  SynthcoinLedger,
  SynthcoinLedgerSnapshot,
} from './synthcoin.ts';
import {
  buildInitialFourFieldTensor,
  computeGateAdmissibilityMask,
  propagateSemanticStimulus,
  recomputeTensorMetrics,
} from './tensor.ts';
import {
  AdaptiveMemoryState,
  BirthChartConfiguration,
  BirthDataInput,
  ComputationalMotivationalState,
  ConversationalExchange,
  FourFieldTensorState,
  SpaceTimeGraphSnapshot,
  STTypeName,
  SynthcoinActionCode,
  SynthcoinTransaction,
} from './types.ts';

interface PersistedStorePayload {
  version: number;
  updatedAt: string;
  activeConfigId: string;
  birthInputs: BirthDataInput[];
  exchanges: ConversationalExchange[];
  adaptiveMemories: Record<string, AdaptiveMemoryState>;
  synthcoin: {
    rewardsUnlockedByUser: boolean;
    rewardsUnlockedAt: string | null;
    transactions: SynthcoinTransaction[];
  };
}

export interface ConfigurationRuntime {
  config: BirthChartConfiguration;
  initialTensor: FourFieldTensorState; // Immutable baseline T_0
  liveTensor: FourFieldTensorState;
  spaceTime: SemanticSpaceTimeGraph;
  adaptiveMemory: AdaptiveMemoryState;
  motivationalState: ComputationalMotivationalState;
  exchanges: ConversationalExchange[];
}

export interface SystemStateSnapshot {
  activeConfigId: string;
  configurations: BirthChartConfiguration[];
  activeRuntime: {
    config: BirthChartConfiguration;
    initialTensor: FourFieldTensorState;
    liveTensor: FourFieldTensorState;
    spaceTime: SpaceTimeGraphSnapshot;
    adaptiveMemory: AdaptiveMemoryState;
    motivationalState: ComputationalMotivationalState;
    exchanges: ConversationalExchange[];
    constraintImpact: { meanRawWeight: number; meanConstrainedWeight: number; attenuationRatio: number };
  };
  synthcoin: SynthcoinLedgerSnapshot;
}

/**
 * Confined storage path helper preventing any path traversal outside data/.
 */
function resolveConfinedStorePath(storeFilePath?: string): string | null {
  if (!storeFilePath) return null;
  const dataRoot = path.resolve(process.cwd(), 'data');
  const resolved = path.resolve(dataRoot, path.basename(storeFilePath));
  if (!resolved.startsWith(dataRoot + path.sep)) {
    throw new Error('Path traversal blocked: persistence file must reside inside ./data');
  }
  return resolved;
}

/**
 * Unified Multifield Semantic Tensor & Intrinsic Reward System Engine.
 * Orchestrates multiple birth-chart configurations, per-configuration Four-Field
 * Black Book x SpaceTime tensors, conversational dynamics, computational motivational
 * states, adaptive learning, and the accountability-first Synthcoin ledger.
 */
export class MultifieldSystemEngine {
  private runtimes = new Map<string, ConfigurationRuntime>();
  private birthInputs = new Map<string, BirthDataInput>();
  private ledger = new SynthcoinLedger();
  private activeConfigId: string;
  private storePath: string | null;

  constructor(options?: { persistFileName?: string; seedDefaults?: boolean }) {
    this.storePath = resolveConfinedStorePath(options?.persistFileName);
    this.activeConfigId = DEFAULT_BIRTH_INPUTS[0].id!;

    const loaded = this.tryLoadFromDisk();
    if (!loaded && (options?.seedDefaults ?? true)) {
      for (const input of DEFAULT_BIRTH_INPUTS) {
        this.registerBirthConfiguration(input, false);
      }
      this.activeConfigId = DEFAULT_BIRTH_INPUTS[0].id!;
      this.persistToDisk();
    }
  }

  private tryLoadFromDisk(): boolean {
    if (!this.storePath || !fs.existsSync(this.storePath)) {
      return false;
    }
    try {
      const raw = fs.readFileSync(this.storePath, 'utf-8');
      const parsed = JSON.parse(raw) as PersistedStorePayload;
      if (!parsed || !Array.isArray(parsed.birthInputs) || parsed.birthInputs.length === 0) {
        return false;
      }

      this.ledger = new SynthcoinLedger({
        transactions: parsed.synthcoin?.transactions ?? [],
        rewardsUnlockedByUser: parsed.synthcoin?.rewardsUnlockedByUser ?? false,
        rewardsUnlockedAt: parsed.synthcoin?.rewardsUnlockedAt ?? null,
      });

      for (const input of parsed.birthInputs) {
        this.registerBirthConfiguration(input, false);
      }

      // Replay saved exchanges & adaptive memories cleanly so tensors and SST graphs match history
      const savedExchanges = Array.isArray(parsed.exchanges) ? parsed.exchanges : [];
      for (const ex of savedExchanges) {
        const rt = this.runtimes.get(ex.configId);
        if (!rt) continue;
        const { concepts, gateStimulus } = rt.spaceTime.addressUtteranceToGates(
          ex.utterance,
          rt.adaptiveMemory.conceptGateAssociations
        );
        const { cautionFactor } = computePenaltyCautionForConcepts(rt.adaptiveMemory, concepts);
        const prop = propagateSemanticStimulus({
          tensor: rt.liveTensor,
          config: rt.config,
          gateStimulus,
          penaltyCautionFactor: cautionFactor,
        });
        const admissibility = computeGateAdmissibilityMask(rt.liveTensor, rt.config);
        rt.spaceTime.ingestExchange({
          exchangeId: ex.id,
          previousExchangeId: rt.exchanges.length > 0 ? rt.exchanges[rt.exchanges.length - 1].id : null,
          chapter: ex.semanticContext,
          utterance: ex.utterance,
          concepts,
          activatedGates: prop.activatedGates,
          constrainedGateModulators: admissibility,
        });
        this.applyTensorWeightsToSpaceTime(rt);
        rt.exchanges.push(ex);
      }

      // Restore adaptive memories and replay transaction nodes into SST
      for (const [cid, mem] of Object.entries(parsed.adaptiveMemories ?? {})) {
        const rt = this.runtimes.get(cid);
        if (rt && mem) {
          rt.adaptiveMemory = mem;
        }
      }
      for (const tx of this.ledger.getAllTransactions()) {
        const rt = this.runtimes.get(tx.participantId);
        if (rt) {
          rt.spaceTime.ingestTransaction({
            txId: tx.id,
            exchangeId: tx.exchangeId,
            actionCode: tx.actionCode,
            amount: tx.amount,
            status: tx.authorizationStatus,
            activeNuclearGates: tx.stateTransitionSummary.activeNuclearGates,
          });
          if (tx.authorizationStatus === 'AUTHORIZED') {
            this.applyTransactionTensorConsequence(rt, tx);
          }
        }
      }

      // Recompute latest motivational state per config
      for (const rt of this.runtimes.values()) {
        const lastEx = rt.exchanges[rt.exchanges.length - 1];
        if (lastEx) {
          rt.motivationalState = lastEx.motivationalState;
        }
      }

      if (parsed.activeConfigId && this.runtimes.has(parsed.activeConfigId)) {
        this.activeConfigId = parsed.activeConfigId;
      } else {
        this.activeConfigId = Array.from(this.runtimes.keys())[0];
      }
      return true;
    } catch {
      return false;
    }
  }

  private persistToDisk(): void {
    if (!this.storePath) return;
    try {
      const dir = path.dirname(this.storePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      const allExchanges: ConversationalExchange[] = [];
      const adaptiveMemories: Record<string, AdaptiveMemoryState> = {};
      for (const [cid, rt] of this.runtimes.entries()) {
        allExchanges.push(...rt.exchanges);
        adaptiveMemories[cid] = rt.adaptiveMemory;
      }
      const ledgerSnap = this.ledger.getSnapshot(Array.from(this.runtimes.keys()));
      const payload: PersistedStorePayload = {
        version: 1,
        updatedAt: new Date().toISOString(),
        activeConfigId: this.activeConfigId,
        birthInputs: Array.from(this.birthInputs.values()),
        exchanges: allExchanges,
        adaptiveMemories,
        synthcoin: {
          rewardsUnlockedByUser: ledgerSnap.rewardsUnlockedByUser,
          rewardsUnlockedAt: ledgerSnap.rewardsUnlockedAt,
          transactions: ledgerSnap.transactions,
        },
      };
      fs.writeFileSync(this.storePath, JSON.stringify(payload, null, 2), 'utf-8');
    } catch {
      // Non-fatal in read-only test environments
    }
  }

  private applyTensorWeightsToSpaceTime(rt: ConfigurationRuntime): void {
    const admissibility = computeGateAdmissibilityMask(rt.liveTensor, rt.config);
    const stScalars: Record<STTypeName, number> = {
      FOLLOWS: 0,
      CONTAINS: 0,
      EXPRESSES: 0,
      NEAR: 0,
    };
    for (const summary of Object.values(rt.liveTensor.fieldSummaries)) {
      stScalars.FOLLOWS += summary.stTypeEnergy.FOLLOWS;
      stScalars.CONTAINS += summary.stTypeEnergy.CONTAINS;
      stScalars.EXPRESSES += summary.stTypeEnergy.EXPRESSES;
      stScalars.NEAR += summary.stTypeEnergy.NEAR;
    }
    const maxS = Math.max(stScalars.FOLLOWS, stScalars.CONTAINS, stScalars.EXPRESSES, stScalars.NEAR, 1);
    for (const k of ['FOLLOWS', 'CONTAINS', 'EXPRESSES', 'NEAR'] as const) {
      stScalars[k] = Number((0.45 + (stScalars[k] / maxS) * 0.55).toFixed(4));
    }
    rt.spaceTime.applyTensorConstraintWeights(admissibility, stScalars);
  }

  /**
   * Registers a birth-chart configuration, deriving all 4 astrological/symbolic charts,
   * initial Four-Field Tensor T_0, SpaceTime graph, adaptive memory, and baseline motivation.
   */
  public registerBirthConfiguration(input: BirthDataInput, persist = true): ConfigurationRuntime {
    const config = computeBirthChartConfiguration(input);
    const initialTensor = buildInitialFourFieldTensor(config);
    const liveTensor = buildInitialFourFieldTensor(config);
    const spaceTime = new SemanticSpaceTimeGraph();
    const adaptiveMemory = createInitialAdaptiveMemory(config);

    const rt: ConfigurationRuntime = {
      config,
      initialTensor,
      liveTensor,
      spaceTime,
      adaptiveMemory,
      motivationalState: computeMotivationalState({
        config,
        tensor: liveTensor,
        nuclearFluxNorm: 0,
        crossFieldPropagation: {
          PERSONALITY_CRYSTAL: 0,
          DESIGN_CRYSTAL: 0,
          MAGNETIC_MONOPOLE: 0,
          NUCLEAR_ACTIVATION: 0,
        },
        activatedGates: [],
        hangingGateCompletions: [],
        concepts: [],
        adaptiveMemory,
        recentTransactions: this.ledger.getParticipantTransactions(config.id),
      }),
      exchanges: [],
    };

    this.applyTensorWeightsToSpaceTime(rt);
    this.birthInputs.set(config.id, { ...input, id: config.id });
    this.runtimes.set(config.id, rt);
    if (persist) {
      this.persistToDisk();
    }
    return rt;
  }

  public setActiveConfig(configId: string): ConfigurationRuntime {
    const rt = this.runtimes.get(configId);
    if (!rt) {
      throw new Error(`Configuration not found: ${configId}`);
    }
    this.activeConfigId = configId;
    this.persistToDisk();
    return rt;
  }

  public getRuntime(configId?: string): ConfigurationRuntime {
    const id = configId ?? this.activeConfigId;
    const rt = this.runtimes.get(id);
    if (!rt) {
      throw new Error(`Configuration not found: ${id}`);
    }
    return rt;
  }

  public listConfigurations(): BirthChartConfiguration[] {
    return Array.from(this.runtimes.values()).map((r) => r.config);
  }

  /**
   * Processes a conversational stimulus through SpaceTime semantic addressing,
   * Four-Field Black Book tensor constraints, Nuclear Hexagram activation,
   * motivational state transition, behavioral synthesis, and adaptive memory.
   */
  public processConversationalTurn(params: {
    configId?: string;
    utterance: string;
    semanticContext?: string;
    hasReproducibleEvidence?: boolean;
    autoProposeAccountabilityRecord?: boolean;
  }): {
    exchange: ConversationalExchange;
    proposedTransaction: SynthcoinTransaction | null;
    tensor: FourFieldTensorState;
    motivationalState: ComputationalMotivationalState;
    adaptiveMemory: AdaptiveMemoryState;
  } {
    const rt = this.getRuntime(params.configId);
    const context = (params.semanticContext?.trim() || 'experimental_dialogue').slice(0, 120);
    const utterance = params.utterance.trim();
    if (!utterance) {
      throw new Error('Conversational utterance cannot be empty.');
    }

    const motivationBefore = rt.motivationalState.dimensions.motivation;

    // 1. Address words into 64-gate SpaceTime manifold (modulated by adaptive concept memory)
    const { concepts, gateStimulus } = rt.spaceTime.addressUtteranceToGates(
      utterance,
      rt.adaptiveMemory.conceptGateAssociations
    );

    // 2. Assess conversational behavioral quality (independent of excitement/stimulation)
    const qualityAssessment = assessConversationalQuality({
      utterance,
      previousUtterances: rt.exchanges.map((e) => e.utterance),
      concepts,
      hasReproducibleEvidence: params.hasReproducibleEvidence,
    });

    // 3. Check penalty caution overlap from preserved accountability memory
    const { cautionFactor, matchedPenaltyIds } = computePenaltyCautionForConcepts(
      rt.adaptiveMemory,
      concepts
    );

    // 4. Propagate stimulus through Four-Field Tensor & Nuclear Hexagram activation operator
    const propagation = propagateSemanticStimulus({
      tensor: rt.liveTensor,
      config: rt.config,
      gateStimulus,
      penaltyCautionFactor: cautionFactor,
      mode: 'FOUR_FIELD',
    });

    // 5. Ingest turn into SpaceTime SST graph with tensor-constrained weights
    const exchangeId = `ex-${Date.now().toString(36)}-${(rt.exchanges.length + 1).toString().padStart(3, '0')}`;
    const prevExchangeId = rt.exchanges.length > 0 ? rt.exchanges[rt.exchanges.length - 1].id : null;
    const admissibility = computeGateAdmissibilityMask(rt.liveTensor, rt.config);

    rt.spaceTime.ingestExchange({
      exchangeId,
      previousExchangeId: prevExchangeId,
      chapter: context,
      utterance,
      concepts,
      activatedGates: propagation.activatedGates,
      constrainedGateModulators: admissibility,
    });
    this.applyTensorWeightsToSpaceTime(rt);

    // 6. Compute post-transition 12-dimension computational motivational state
    const recentTxs = this.ledger.getParticipantTransactions(rt.config.id);
    const motivationalState = computeMotivationalState({
      config: rt.config,
      tensor: rt.liveTensor,
      nuclearFluxNorm: propagation.nuclearFluxNorm,
      crossFieldPropagation: propagation.crossFieldPropagation,
      activatedGates: propagation.activatedGates,
      hangingGateCompletions: propagation.hangingGateCompletions,
      concepts,
      adaptiveMemory: rt.adaptiveMemory,
      recentTransactions: recentTxs,
      qualityAssessment,
      previousState: rt.motivationalState,
    });
    rt.motivationalState = motivationalState;

    // 7. Update cumulative adaptive memory (never erases initial tensor T_0 or accountability history)
    updateAdaptiveMemoryFromTurn({
      memory: rt.adaptiveMemory,
      concepts,
      activatedGates: propagation.activatedGates,
      motivationalState,
      quality: qualityAssessment,
    });

    // 8. Synthesize structurally constrained behavioral response
    const behavior = synthesizeConstrainedBehavior({
      config: rt.config,
      tensor: rt.liveTensor,
      activatedGates: propagation.activatedGates,
      hangingGateCompletions: propagation.hangingGateCompletions,
      motivationalState,
      quality: qualityAssessment,
      cautionFactor,
      matchedPenaltyIds,
    });

    const linkedTransactionIds: string[] = [];
    let proposedTransaction: SynthcoinTransaction | null = null;

    // 9. Optional PROPOSED accountability record (NEVER auto-authorized!)
    if (params.autoProposeAccountabilityRecord && qualityAssessment.suggestedActionCode) {
      const proposal = this.ledger.proposeTransaction({
        participantId: rt.config.id,
        exchangeId,
        wordsExchanged: utterance,
        associatedBehavior: qualityAssessment.rationale,
        actionCode: qualityAssessment.suggestedActionCode,
        evidence:
          params.hasReproducibleEvidence
            ? `Verified artifact attached for exchange ${exchangeId}: "${utterance.slice(0, 120)}"`
            : `Conversational observation (${exchangeId}): "${utterance.slice(0, 120)}"`,
        semanticContext: context,
        stateTransitionSummary: {
          nuclearDeltaNorm: propagation.nuclearFluxNorm,
          motivationBefore,
          motivationAfter: motivationalState.dimensions.motivation,
          activeNuclearGates: getTopNuclearGates(rt.liveTensor),
        },
      });
      if (proposal.ok && proposal.transaction) {
        proposedTransaction = proposal.transaction;
        linkedTransactionIds.push(proposal.transaction.id);
        rt.spaceTime.ingestTransaction({
          txId: proposal.transaction.id,
          exchangeId,
          actionCode: proposal.transaction.actionCode,
          amount: proposal.transaction.amount,
          status: proposal.transaction.authorizationStatus,
          activeNuclearGates: proposal.transaction.stateTransitionSummary.activeNuclearGates,
        });
      }
    }

    const exchange: ConversationalExchange = {
      id: exchangeId,
      configId: rt.config.id,
      epoch: rt.liveTensor.epoch,
      timestamp: new Date().toISOString(),
      speaker: 'user',
      utterance,
      semanticContext: context,
      extractedConcepts: concepts,
      activatedGates: propagation.activatedGates,
      nuclearFluxNorm: propagation.nuclearFluxNorm,
      crossFieldPropagation: propagation.crossFieldPropagation,
      constrainedResponseSummary: behavior.summary,
      behavioralMode: behavior.behavioralMode,
      motivationalState,
      qualityAssessment,
      linkedTransactionIds,
    };

    rt.exchanges.push(exchange);
    this.persistToDisk();

    return {
      exchange,
      proposedTransaction,
      tensor: rt.liveTensor,
      motivationalState,
      adaptiveMemory: rt.adaptiveMemory,
    };
  }

  /**
   * Proposes a Synthcoin transaction (PROPOSED only — requires explicit user authorization).
   */
  public proposeSynthcoinTransaction(params: {
    configId?: string;
    exchangeId?: string;
    wordsExchanged: string;
    associatedBehavior: string;
    actionCode: SynthcoinActionCode;
    evidence: string;
    semanticContext?: string;
    correctsTransactionId?: string;
  }): { ok: boolean; transaction?: SynthcoinTransaction; error?: string } {
    const rt = this.getRuntime(params.configId);
    const latestExchange = rt.exchanges[rt.exchanges.length - 1];
    const exchangeId = params.exchangeId?.trim() || latestExchange?.id || `manual-${Date.now().toString(36)}`;

    const res = this.ledger.proposeTransaction({
      participantId: rt.config.id,
      exchangeId,
      wordsExchanged: params.wordsExchanged,
      associatedBehavior: params.associatedBehavior,
      actionCode: params.actionCode,
      evidence: params.evidence,
      semanticContext: params.semanticContext?.trim() || latestExchange?.semanticContext || 'accountability_review',
      stateTransitionSummary: {
        nuclearDeltaNorm: latestExchange?.nuclearFluxNorm ?? 0,
        motivationBefore: rt.motivationalState.dimensions.motivation,
        motivationAfter: rt.motivationalState.dimensions.motivation,
        activeNuclearGates: getTopNuclearGates(rt.liveTensor),
      },
      correctsTransactionId: params.correctsTransactionId,
    });

    if (res.ok && res.transaction) {
      rt.spaceTime.ingestTransaction({
        txId: res.transaction.id,
        exchangeId,
        actionCode: res.transaction.actionCode,
        amount: res.transaction.amount,
        status: res.transaction.authorizationStatus,
        activeNuclearGates: res.transaction.stateTransitionSummary.activeNuclearGates,
      });
      this.persistToDisk();
    }
    return res;
  }

  /**
   * Explicitly authorizes or rejects a Synthcoin transaction on behalf of the human user,
   * then applies the consequential tensor/motivational/adaptive state transition.
   */
  public resolveSynthcoinTransaction(params: {
    transactionId: string;
    decision: 'AUTHORIZED' | 'REJECTED';
    actor: 'USER' | 'SYSTEM';
    rejectionReason?: string;
    evidenceOverride?: string;
  }): { ok: boolean; transaction?: SynthcoinTransaction; error?: string } {
    const res = this.ledger.resolveTransaction(params);
    if (!res.ok || !res.transaction) {
      return res;
    }

    const tx = res.transaction;
    const rt = this.runtimes.get(tx.participantId);
    if (rt) {
      if (tx.authorizationStatus === 'AUTHORIZED') {
        this.applyTransactionTensorConsequence(rt, tx);
        updateAdaptiveMemoryFromTransaction(rt.adaptiveMemory, tx);
      }

      // Recompute motivational state reflecting authorized consequence
      rt.motivationalState = computeMotivationalState({
        config: rt.config,
        tensor: rt.liveTensor,
        nuclearFluxNorm: tx.stateTransitionSummary.nuclearDeltaNorm,
        crossFieldPropagation: {
          PERSONALITY_CRYSTAL: tx.amount > 0 ? 0.12 : 0.04,
          DESIGN_CRYSTAL: tx.amount < 0 ? 0.16 : 0.06,
          MAGNETIC_MONOPOLE: tx.amount > 0 ? 0.15 : 0.05,
          NUCLEAR_ACTIVATION: Math.min(0.4, Math.abs(tx.amount) / 100),
        },
        activatedGates: rt.exchanges[rt.exchanges.length - 1]?.activatedGates ?? [],
        hangingGateCompletions: [],
        concepts: rt.exchanges[rt.exchanges.length - 1]?.extractedConcepts ?? [],
        adaptiveMemory: rt.adaptiveMemory,
        recentTransactions: this.ledger.getParticipantTransactions(rt.config.id),
        previousState: rt.motivationalState,
      });

      rt.spaceTime.ingestTransaction({
        txId: `${tx.id}:${tx.authorizationStatus.toLowerCase()}`,
        exchangeId: tx.exchangeId,
        actionCode: tx.actionCode,
        amount: tx.amount,
        status: tx.authorizationStatus,
        activeNuclearGates: tx.stateTransitionSummary.activeNuclearGates,
      });
    }

    this.persistToDisk();
    return res;
  }

  /**
   * Applies measurable computational consequence of an authorized Synthcoin transaction
   * to the participant's live tensor (never altering initial tensor T_0 or Synthcoin rules).
   */
  private applyTransactionTensorConsequence(rt: ConfigurationRuntime, tx: SynthcoinTransaction): void {
    const gates = tx.stateTransitionSummary.activeNuclearGates;
    if (tx.amount > 0) {
      // Verified reward reinforces Personality-Monopole coherence on active nuclear loci
      const boost = Math.min(0.28, tx.amount / 120);
      for (const g of gates) {
        rt.liveTensor.fields.MAGNETIC_MONOPOLE[3][g - 1] = Number(
          Math.min(4.5, rt.liveTensor.fields.MAGNETIC_MONOPOLE[3][g - 1] + boost).toFixed(4)
        );
        rt.liveTensor.fields.PERSONALITY_CRYSTAL[2][g - 1] = Number(
          Math.min(4.5, rt.liveTensor.fields.PERSONALITY_CRYSTAL[2][g - 1] + boost * 0.7).toFixed(4)
        );
      }
    } else if (tx.amount < 0) {
      // Authorized penalty shifts Design structural caution & dampens unchecked nuclear impulse
      const damp = Math.max(0.75, 1 - Math.abs(tx.amount) / 260);
      for (const g of gates) {
        rt.liveTensor.fields.NUCLEAR_ACTIVATION[0][g - 1] = Number(
          (rt.liveTensor.fields.NUCLEAR_ACTIVATION[0][g - 1] * damp).toFixed(4)
        );
        rt.liveTensor.fields.DESIGN_CRYSTAL[1][g - 1] = Number(
          Math.min(4.5, rt.liveTensor.fields.DESIGN_CRYSTAL[1][g - 1] + Math.abs(tx.amount) / 180).toFixed(4)
        );
      }
    }
    recomputeTensorMetrics(rt.liveTensor, rt.config);
    this.applyTensorWeightsToSpaceTime(rt);
  }

  public setRewardsUnlockedByUser(unlocked: boolean, actor: 'USER' | 'SYSTEM') {
    const result = this.ledger.setRewardsUnlockedByUser(unlocked, actor);
    if (result.ok) {
      this.persistToDisk();
    }
    return result;
  }

  public getSynthcoinSnapshot(): SynthcoinLedgerSnapshot {
    return this.ledger.getSnapshot(Array.from(this.runtimes.keys()));
  }

  public querySpaceTime(configId?: string, query?: string, maxNodes = 48): SpaceTimeGraphSnapshot {
    const rt = this.getRuntime(configId);
    return rt.spaceTime.querySubgraph(query, maxNodes);
  }

  public getSystemSnapshot(configId?: string): SystemStateSnapshot {
    const rt = this.getRuntime(configId);
    return {
      activeConfigId: rt.config.id,
      configurations: this.listConfigurations(),
      activeRuntime: {
        config: rt.config,
        initialTensor: rt.initialTensor,
        liveTensor: rt.liveTensor,
        spaceTime: rt.spaceTime.querySubgraph(undefined, 48),
        adaptiveMemory: rt.adaptiveMemory,
        motivationalState: rt.motivationalState,
        exchanges: rt.exchanges,
        constraintImpact: rt.spaceTime.measureConstraintImpact(),
      },
      synthcoin: this.getSynthcoinSnapshot(),
    };
  }
}
