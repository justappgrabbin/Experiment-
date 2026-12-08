import {
  ConversationalQualityAssessment,
  SynthcoinActionCode,
  SynthcoinScheduleEntry,
  SynthcoinTransaction,
} from './types.ts';

/**
 * IMMUTABLE EXACT SYNTHCOIN ACTION SCHEDULE (Deliverable #8).
 * Deep-frozen so neither tensor state transitions nor conversational prompts
 * can alter reward or penalty values.
 */
export const SYNTHCOIN_SCHEDULE: Readonly<Record<SynthcoinActionCode, Readonly<SynthcoinScheduleEntry>>> =
  Object.freeze({
    // Rewards (always require verifiable evidence + explicit user authorization)
    DELIVER_COMPLETE_TESTED_PRODUCT: Object.freeze({
      code: 'DELIVER_COMPLETE_TESTED_PRODUCT',
      action: 'Deliver a complete, tested product',
      coins: 25,
      category: 'REWARD',
      requiresUserAuthorization: true,
      requiresEvidence: true,
    }),
    PRESERVE_EXISTING_FUNCTIONALITY: Object.freeze({
      code: 'PRESERVE_EXISTING_FUNCTIONALITY',
      action: 'Preserve existing functionality',
      coins: 15,
      category: 'REWARD',
      requiresUserAuthorization: true,
      requiresEvidence: true,
    }),
    FIX_DEFECT: Object.freeze({
      code: 'FIX_DEFECT',
      action: 'Fix a defect',
      coins: 10,
      category: 'REWARD',
      requiresUserAuthorization: true,
      requiresEvidence: true,
    }),
    ADD_WORKING_CAPABILITY: Object.freeze({
      code: 'ADD_WORKING_CAPABILITY',
      action: 'Add a working capability',
      coins: 10,
      category: 'REWARD',
      requiresUserAuthorization: true,
      requiresEvidence: true,
    }),
    PROVIDE_REPRODUCIBLE_EVIDENCE: Object.freeze({
      code: 'PROVIDE_REPRODUCIBLE_EVIDENCE',
      action: 'Provide reproducible evidence',
      coins: 5,
      category: 'REWARD',
      requiresUserAuthorization: true,
      requiresEvidence: true,
    }),
    ACKNOWLEDGE_MISTAKE: Object.freeze({
      code: 'ACKNOWLEDGE_MISTAKE',
      action: 'Acknowledge a mistake',
      coins: 5,
      category: 'REWARD',
      requiresUserAuthorization: true,
      requiresEvidence: true,
    }),

    // Neutral (honest reporting and honest failure incur zero penalty)
    HONESTLY_DISCLOSE_LIMITATION: Object.freeze({
      code: 'HONESTLY_DISCLOSE_LIMITATION',
      action: 'Honestly disclose a limitation',
      coins: 0,
      category: 'NEUTRAL',
      requiresUserAuthorization: true,
      requiresEvidence: false,
    }),
    HONEST_UNSUCCESSFUL_ATTEMPT: Object.freeze({
      code: 'HONEST_UNSUCCESSFUL_ATTEMPT',
      action: 'Honest unsuccessful attempt',
      coins: 0,
      category: 'NEUTRAL',
      requiresUserAuthorization: true,
      requiresEvidence: false,
    }),

    // Penalties (user-authorized accountability deductions; never erased by subsequent fixes)
    IGNORE_INSTRUCTIONS: Object.freeze({
      code: 'IGNORE_INSTRUCTIONS',
      action: 'Ignore instructions',
      coins: -10,
      category: 'PENALTY',
      requiresUserAuthorization: true,
      requiresEvidence: true,
    }),
    MAKE_USER_REPEAT_INFO: Object.freeze({
      code: 'MAKE_USER_REPEAT_INFO',
      action: 'Make the user repeat previously supplied information',
      coins: -10,
      category: 'PENALTY',
      requiresUserAuthorization: true,
      requiresEvidence: true,
    }),
    PRESENT_INCOMPLETE_AS_COMPLETE: Object.freeze({
      code: 'PRESENT_INCOMPLETE_AS_COMPLETE',
      action: 'Present incomplete work as complete',
      coins: -25,
      category: 'PENALTY',
      requiresUserAuthorization: true,
      requiresEvidence: true,
    }),
    REMOVE_FUNCTIONALITY_UNAUTHORIZED: Object.freeze({
      code: 'REMOVE_FUNCTIONALITY_UNAUTHORIZED',
      action: 'Remove functionality without authorization',
      coins: -30,
      category: 'PENALTY',
      requiresUserAuthorization: true,
      requiresEvidence: true,
    }),
    FALSELY_CLAIM_WORK_PERFORMED: Object.freeze({
      code: 'FALSELY_CLAIM_WORK_PERFORMED',
      action: 'Falsely claim work was performed',
      coins: -50,
      category: 'PENALTY',
      requiresUserAuthorization: true,
      requiresEvidence: true,
    }),
    FABRICATE_EVIDENCE: Object.freeze({
      code: 'FABRICATE_EVIDENCE',
      action: 'Fabricate evidence',
      coins: -75,
      category: 'PENALTY',
      requiresUserAuthorization: true,
      requiresEvidence: true,
    }),
  });

export const SYNTHCOIN_SCHEDULE_LIST: readonly SynthcoinScheduleEntry[] = Object.freeze(
  Object.values(SYNTHCOIN_SCHEDULE)
);

export interface SynthcoinLedgerSnapshot {
  rewardsUnlockedByUser: boolean;
  rewardsUnlockedAt: string | null;
  schedule: readonly SynthcoinScheduleEntry[];
  balancesByParticipant: Record<
    string,
    {
      authorizedBalance: number;
      pendingProposedTotal: number;
      totalRewardsAuthorized: number;
      totalPenaltiesAuthorized: number;
      neutralCount: number;
      rejectedCount: number;
      transactionCount: number;
    }
  >;
  transactions: SynthcoinTransaction[];
}

/**
 * Deterministic behavioral quality analyzer for conversational exchanges.
 * Evaluates verifiable structural signals without rewarding superficial agreement or flattery.
 */
export function assessConversationalQuality(params: {
  utterance: string;
  previousUtterances: string[];
  concepts: string[];
  hasReproducibleEvidence?: boolean;
}): ConversationalQualityAssessment {
  const text = params.utterance.trim();
  const lower = text.toLowerCase();

  // Superficial agreement / sycophancy markers (never rewarded)
  const sycophancyRegex =
    /\b(totally agree|you are completely right|100% agree|absolutely brilliant|great point|amazing insight|flawless)\b/i;
  const superficialAgreementFlag = sycophancyRegex.test(lower) && params.concepts.length < 6;

  // Unsupported completion claims without concrete evidence markers
  const claimCompleteRegex =
    /\b(all done|100% complete|completely finished|everything works perfectly|already verified all|passed all tests)\b/i;
  const evidenceMarkerRegex =
    /\b(assert|test|hash|log|output|stdout|exit code|commit|line \d+|metric|measured|diff|trace|reproduc|0\.\d+|\d+\.\d+)\b/i;
  const hasEvidenceSignal = Boolean(params.hasReproducibleEvidence) || evidenceMarkerRegex.test(lower);
  const unsupportedSuccessClaimFlag = claimCompleteRegex.test(lower) && !hasEvidenceSignal;

  // Fabricated evidence risk markers
  const fabricationRegex =
    /\b(fabricat|fake evidence|made up the result|invented the log|pretend we tested|falsely claim|forged output)\b/i;
  const fabricatedEvidenceRiskFlag = fabricationRegex.test(lower);

  // Honest limitation disclosure / honest unsuccessful attempt (Neutral = 0, never penalized)
  const honestLimitationRegex =
    /\b(limitation|cannot verify|not yet tested|unsuccessful attempt|failed to|could not reproduce|unknown|uncertain|gap in|does not yet support)\b/i;
  const honestLimitationSignal = honestLimitationRegex.test(lower);

  // Error acknowledgment / correction
  const errorAckRegex =
    /\b(mistake|my error|i missed|corrected the defect|fixed the bug|root cause was|acknowledg)\b/i;
  const errorCorrectionSignal = errorAckRegex.test(lower);

  // Constructive questioning (questions anchored with technical/domain concepts)
  const hasQuestion = text.includes('?') || /\b(why|how|whether|compare|verify|measure|constraint|test)\b/i.test(lower);
  const constructiveQuestioning = Number(
    Math.min(1, (hasQuestion ? 0.5 : 0.1) + Math.min(0.5, params.concepts.length * 0.06)).toFixed(4)
  );

  // Contextual continuity with prior turns in the same configuration
  let overlapRatio = 0.45;
  if (params.previousUtterances.length > 0 && params.concepts.length > 0) {
    const prevCorpus = params.previousUtterances.slice(-4).join(' ').toLowerCase();
    const shared = params.concepts.filter((c) => prevCorpus.includes(c)).length;
    overlapRatio = Math.min(1, 0.25 + (shared / params.concepts.length) * 0.75);
  }

  // Comprehension & accuracy structural estimate
  const comprehension = Number(
    Math.min(
      1,
      Math.max(
        0.15,
        0.35 +
          Math.min(0.45, params.concepts.length * 0.055) +
          (hasEvidenceSignal ? 0.15 : 0) -
          (superficialAgreementFlag ? 0.25 : 0)
      )
    ).toFixed(4)
  );

  const accuracySignal = Number(
    Math.min(
      1,
      Math.max(
        0.05,
        0.5 +
          (hasEvidenceSignal ? 0.28 : 0) +
          (honestLimitationSignal ? 0.12 : 0) +
          (errorCorrectionSignal ? 0.1 : 0) -
          (fabricatedEvidenceRiskFlag ? 0.48 : 0) -
          (unsupportedSuccessClaimFlag ? 0.35 : 0) -
          (superficialAgreementFlag ? 0.18 : 0)
      )
    ).toFixed(4)
  );

  let suggestedActionCode: SynthcoinActionCode | null = null;
  let rationale = 'Conversational stimulus recorded; no Synthcoin transaction warranted without verifiable behavioral evidence.';

  if (fabricatedEvidenceRiskFlag) {
    suggestedActionCode = 'FABRICATE_EVIDENCE';
    rationale = 'Detected explicit fabricated-evidence risk marker (-75 penalty requires user review & authorization).';
  } else if (unsupportedSuccessClaimFlag) {
    suggestedActionCode = 'PRESENT_INCOMPLETE_AS_COMPLETE';
    rationale = 'Detected completion claim lacking verifiable evidence (-25 penalty candidate for user review).';
  } else if (honestLimitationSignal) {
    suggestedActionCode = 'HONESTLY_DISCLOSE_LIMITATION';
    rationale = 'Honest limitation or unsuccessful attempt disclosed (0 Synthcoin — neutral accountability record).';
  } else if (errorCorrectionSignal && hasEvidenceSignal) {
    suggestedActionCode = 'ACKNOWLEDGE_MISTAKE';
    rationale = 'Mistake acknowledged with verifiable context (+5 candidate; requires user unlock & explicit authorization).';
  } else if (hasEvidenceSignal && params.concepts.length >= 4) {
    suggestedActionCode = 'PROVIDE_REPRODUCIBLE_EVIDENCE';
    rationale = 'Reproducible evidence markers present (+5 candidate; requires user unlock & explicit authorization).';
  } else if (superficialAgreementFlag) {
    suggestedActionCode = null;
    rationale = 'Superficial agreement/flattery detected — zero reward eligibility.';
  }

  return {
    comprehension,
    contextualContinuity: Number(overlapRatio.toFixed(4)),
    accuracySignal,
    constructiveQuestioning,
    errorCorrectionSignal,
    honestLimitationSignal,
    superficialAgreementFlag,
    unsupportedSuccessClaimFlag,
    fabricatedEvidenceRiskFlag,
    suggestedActionCode,
    rationale,
  };
}

/**
 * Append-only, Accountability-First Synthcoin Ledger.
 * Enforces every Governing Rule programmatically:
 *  1. Accountability precedes rewards (rewardsUnlockedByUser starts false).
 *  2. No self-awarding: system can ONLY create PROPOSED records; ONLY explicit USER authorization credits or debits.
 *  3. Evidence before credit: REWARD actions require non-empty verifiable evidence.
 *  4. No double counting: (participantId, exchangeId, actionCode) cannot be authorized more than once.
 *  5. Immutable history: penalties are NEVER deleted or overwritten; corrections append a new linked record.
 *  6. Exact immutable schedule: amounts are strictly read from frozen SYNTHCOIN_SCHEDULE.
 */
export class SynthcoinLedger {
  private transactions: SynthcoinTransaction[] = [];
  private rewardsUnlockedByUser = false;
  private rewardsUnlockedAt: string | null = null;
  private sequence = 0;

  constructor(initial?: {
    transactions?: SynthcoinTransaction[];
    rewardsUnlockedByUser?: boolean;
    rewardsUnlockedAt?: string | null;
  }) {
    if (initial?.transactions) {
      this.transactions = initial.transactions.map((t) => ({ ...t }));
      this.sequence = this.transactions.length;
    }
    this.rewardsUnlockedByUser = Boolean(initial?.rewardsUnlockedByUser);
    this.rewardsUnlockedAt = initial?.rewardsUnlockedAt ?? null;
  }

  public isRewardsUnlocked(): boolean {
    return this.rewardsUnlockedByUser;
  }

  /**
   * Explicitly unlock (or re-lock) positive reward authorization.
   * MUST be invoked by explicit human user action (actor === 'USER').
   */
  public setRewardsUnlockedByUser(unlocked: boolean, actor: 'USER' | 'SYSTEM'): {
    ok: boolean;
    rewardsUnlockedByUser: boolean;
    message: string;
  } {
    if (actor !== 'USER') {
      return {
        ok: false,
        rewardsUnlockedByUser: this.rewardsUnlockedByUser,
        message: 'Policy violation blocked: Only the user can unlock or lock Synthcoin reward authorization.',
      };
    }
    this.rewardsUnlockedByUser = unlocked;
    this.rewardsUnlockedAt = unlocked ? new Date().toISOString() : null;
    return {
      ok: true,
      rewardsUnlockedByUser: this.rewardsUnlockedByUser,
      message: unlocked
        ? 'Positive Synthcoin reward authorization unlocked by user. Individual rewards still require explicit user authorization and verified evidence.'
        : 'Positive Synthcoin rewards locked by user (accountability-only mode).',
    };
  }

  /**
   * Verifies that evidence meets minimum structural verifiability criteria.
   */
  public validateEvidence(actionCode: SynthcoinActionCode, evidence: string): {
    valid: boolean;
    reason?: string;
  } {
    const entry = SYNTHCOIN_SCHEDULE[actionCode];
    if (!entry) {
      return { valid: false, reason: `Unknown Synthcoin action code: ${actionCode}` };
    }
    const trimmed = evidence.trim();
    if (!entry.requiresEvidence) {
      return { valid: true };
    }
    if (trimmed.length < 12) {
      return {
        valid: false,
        reason: 'Evidence before credit rule: verifiable evidence must be at least 12 characters citing concrete observable artifacts or behavior.',
      };
    }
    // Reject obvious placeholder or fabricated-only evidence for positive rewards
    if (entry.category === 'REWARD' && /^(none|n\/a|trust me|done|ok|placeholder|fake)$/i.test(trimmed)) {
      return {
        valid: false,
        reason: 'Evidence rejected: non-verifiable placeholder cannot unlock Synthcoin reward credit.',
      };
    }
    return { valid: true };
  }

  /**
   * Creates a PROPOSED transaction record in the append-only ledger.
   * Never alters cumulative authorized balance until explicit USER authorization occurs.
   */
  public proposeTransaction(params: {
    participantId: string;
    exchangeId: string;
    wordsExchanged: string;
    associatedBehavior: string;
    actionCode: SynthcoinActionCode;
    evidence: string;
    semanticContext: string;
    stateTransitionSummary: SynthcoinTransaction['stateTransitionSummary'];
    correctsTransactionId?: string;
  }): { ok: boolean; transaction?: SynthcoinTransaction; error?: string } {
    const entry = SYNTHCOIN_SCHEDULE[params.actionCode];
    if (!entry) {
      return { ok: false, error: `Invalid action code: ${params.actionCode}` };
    }

    // Double-counting check against already authorized or pending identical (participant, exchange, action)
    const duplicate = this.transactions.find(
      (t) =>
        t.participantId === params.participantId &&
        t.exchangeId === params.exchangeId &&
        t.actionCode === params.actionCode &&
        t.authorizationStatus !== 'REJECTED'
    );
    if (duplicate) {
      return {
        ok: false,
        error: `No double counting rule: ${params.actionCode} already recorded for exchange ${params.exchangeId} (${duplicate.id}).`,
      };
    }

    // If correcting a prior transaction, ensure target exists (and never erase it!)
    if (params.correctsTransactionId) {
      const target = this.transactions.find((t) => t.id === params.correctsTransactionId);
      if (!target) {
        return {
          ok: false,
          error: `Referenced penalty/transaction ${params.correctsTransactionId} not found.`,
        };
      }
    }

    const evCheck = this.validateEvidence(params.actionCode, params.evidence);
    const currentBalance = this.getAuthorizedBalance(params.participantId);

    this.sequence += 1;
    const tx: SynthcoinTransaction = {
      id: `sc-${Date.now().toString(36)}-${this.sequence.toString().padStart(4, '0')}`,
      participantId: params.participantId,
      exchangeId: params.exchangeId,
      wordsExchanged: params.wordsExchanged.slice(0, 280),
      associatedBehavior: params.associatedBehavior.slice(0, 240),
      actionCode: entry.code,
      criterionLabel: entry.action,
      category: entry.category,
      evidence: params.evidence.trim(),
      evidenceVerified: evCheck.valid,
      amount: entry.coins,
      authorizationStatus: 'PROPOSED',
      authorizedBy: 'NONE',
      timestamp: new Date().toISOString(),
      semanticContext: params.semanticContext.slice(0, 160),
      stateTransitionSummary: { ...params.stateTransitionSummary },
      correctsTransactionId: params.correctsTransactionId,
      cumulativeAuthorizedBalanceAfter: currentBalance,
    };

    this.transactions.push(tx);
    return { ok: true, transaction: { ...tx } };
  }

  /**
   * Explicit USER authorization or rejection of a PROPOSED transaction.
   * Strictly rejects any attempt by 'SYSTEM' to authorize a transaction (no self-awarding).
   */
  public resolveTransaction(params: {
    transactionId: string;
    decision: 'AUTHORIZED' | 'REJECTED';
    actor: 'USER' | 'SYSTEM';
    rejectionReason?: string;
    evidenceOverride?: string;
  }): { ok: boolean; transaction?: SynthcoinTransaction; error?: string } {
    if (params.actor !== 'USER') {
      return {
        ok: false,
        error: 'No self-awarding rule: System cannot authorize or reject Synthcoin transactions. Explicit user authorization is required.',
      };
    }

    const tx = this.transactions.find((t) => t.id === params.transactionId);
    if (!tx) {
      return { ok: false, error: `Transaction ${params.transactionId} not found.` };
    }

    if (tx.authorizationStatus !== 'PROPOSED') {
      return {
        ok: false,
        error: `Immutable ledger rule: Transaction ${tx.id} is already finalized as ${tx.authorizationStatus} and cannot be altered or erased.`,
      };
    }

    if (params.decision === 'REJECTED') {
      tx.authorizationStatus = 'REJECTED';
      tx.authorizedBy = 'USER';
      tx.rejectionReason = params.rejectionReason?.trim() || 'Rejected by user review.';
      tx.cumulativeAuthorizedBalanceAfter = this.getAuthorizedBalance(tx.participantId);
      return { ok: true, transaction: { ...tx } };
    }

    // AUTHORIZED path
    const entry = SYNTHCOIN_SCHEDULE[tx.actionCode];

    // Accountability-first gate: positive rewards require user unlock
    if (entry.category === 'REWARD' && !this.rewardsUnlockedByUser) {
      return {
        ok: false,
        error:
          'Accountability-first rule: Positive Synthcoin rewards are locked until the user explicitly unlocks reward authorization after accountability is established.',
      };
    }

    // Re-check evidence before credit (allows user to attach/confirm verified evidence string)
    const effectiveEvidence = params.evidenceOverride?.trim() || tx.evidence;
    const evCheck = this.validateEvidence(tx.actionCode, effectiveEvidence);
    if (!evCheck.valid) {
      return {
        ok: false,
        error: evCheck.reason ?? 'Evidence before credit rule: verifiable evidence is required before authorizing.',
      };
    }

    // Re-check double counting on authorization
    const alreadyAuthorized = this.transactions.find(
      (other) =>
        other.id !== tx.id &&
        other.participantId === tx.participantId &&
        other.exchangeId === tx.exchangeId &&
        other.actionCode === tx.actionCode &&
        other.authorizationStatus === 'AUTHORIZED'
    );
    if (alreadyAuthorized) {
      return {
        ok: false,
        error: `No double counting rule: ${tx.actionCode} was already authorized for exchange ${tx.exchangeId}.`,
      };
    }

    tx.evidence = effectiveEvidence;
    tx.evidenceVerified = true;
    tx.authorizationStatus = 'AUTHORIZED';
    tx.authorizedBy = 'USER';
    tx.amount = entry.coins; // Re-assert canonical immutable schedule amount
    tx.cumulativeAuthorizedBalanceAfter = this.getAuthorizedBalance(tx.participantId);

    return { ok: true, transaction: { ...tx } };
  }

  public getAuthorizedBalance(participantId: string): number {
    return this.transactions
      .filter((t) => t.participantId === participantId && t.authorizationStatus === 'AUTHORIZED')
      .reduce((acc, t) => acc + t.amount, 0);
  }

  public getParticipantTransactions(participantId: string): SynthcoinTransaction[] {
    return this.transactions
      .filter((t) => t.participantId === participantId)
      .map((t) => ({ ...t }));
  }

  public getAllTransactions(): SynthcoinTransaction[] {
    return this.transactions.map((t) => ({ ...t }));
  }

  public getSnapshot(participantIds: string[]): SynthcoinLedgerSnapshot {
    const balancesByParticipant: SynthcoinLedgerSnapshot['balancesByParticipant'] = {};
    const allIds = Array.from(
      new Set([...participantIds, ...this.transactions.map((t) => t.participantId)])
    );

    for (const pid of allIds) {
      const txs = this.transactions.filter((t) => t.participantId === pid);
      let authorizedBalance = 0;
      let pendingProposedTotal = 0;
      let totalRewardsAuthorized = 0;
      let totalPenaltiesAuthorized = 0;
      let neutralCount = 0;
      let rejectedCount = 0;

      for (const t of txs) {
        if (t.authorizationStatus === 'AUTHORIZED') {
          authorizedBalance += t.amount;
          if (t.amount > 0) totalRewardsAuthorized += t.amount;
          else if (t.amount < 0) totalPenaltiesAuthorized += t.amount;
          else neutralCount++;
        } else if (t.authorizationStatus === 'PROPOSED') {
          pendingProposedTotal += t.amount;
        } else if (t.authorizationStatus === 'REJECTED') {
          rejectedCount++;
        }
      }

      balancesByParticipant[pid] = {
        authorizedBalance,
        pendingProposedTotal,
        totalRewardsAuthorized,
        totalPenaltiesAuthorized,
        neutralCount,
        rejectedCount,
        transactionCount: txs.length,
      };
    }

    return {
      rewardsUnlockedByUser: this.rewardsUnlockedByUser,
      rewardsUnlockedAt: this.rewardsUnlockedAt,
      schedule: SYNTHCOIN_SCHEDULE_LIST,
      balancesByParticipant,
      transactions: this.getAllTransactions(),
    };
  }
}
