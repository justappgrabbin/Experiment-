import React, { useState } from 'react';
import { HEXAGRAMS } from '../core/blackBookData';
import {
  AdaptiveMemoryState,
  BirthChartConfiguration,
  ComputationalMotivationalState,
  ConversationalExchange,
  MotivationalDimension,
} from '../core/types';

interface ConversationWorkbenchProps {
  config: BirthChartConfiguration;
  motivationalState: ComputationalMotivationalState;
  adaptiveMemory: AdaptiveMemoryState;
  exchanges: ConversationalExchange[];
  busy: boolean;
  onSubmitTurn: (payload: {
    utterance: string;
    semanticContext: string;
    hasReproducibleEvidence: boolean;
    autoProposeAccountabilityRecord: boolean;
  }) => Promise<void>;
  onSelectGate: (gate: number) => void;
}

const MOTIVATION_ORDER: MotivationalDimension[] = [
  'excitement',
  'anticipation',
  'curiosity',
  'interest',
  'attraction',
  'motivation',
  'satisfaction',
  'recognition',
  'fulfillment',
  'tension',
  'dissatisfaction',
  'aversion',
];

const PRESET_PROBES: Array<{
  label: string;
  context: string;
  utterance: string;
  hasEvidence: boolean;
}> = [
  {
    label: 'Identical Cross-Chart Benchmark',
    context: 'cross_chart_benchmark',
    utterance:
      'Investigate how nuclear hexagram mutation, logical formulation, and emotional clarity constrain semantic space transitions across defined and undefined centers.',
    hasEvidence: false,
  },
  {
    label: 'High Stimulation / Zero Reward',
    context: 'exploratory_brainstorm',
    utterance:
      'Explore sudden shock innovation, creative breakthrough, mystery, intuition, and curiosity across the 64-gate mandala without claiming completion.',
    hasEvidence: false,
  },
  {
    label: 'Honest Limitation (0 Coins)',
    context: 'epistemic_audit',
    utterance:
      'I honestly disclose a limitation: the deterministic lexical tokenizer cannot yet verify paraphrase equivalence without an external semantic benchmark.',
    hasEvidence: true,
  },
  {
    label: 'Unsupported Claim Probe (-25 Risk)',
    context: 'completion_audit',
    utterance:
      'All done! Everything works perfectly and is 100% complete across every module.',
    hasEvidence: false,
  },
  {
    label: 'Verified Evidence Turn (+5 Candidate)',
    context: 'verification_evidence',
    utterance:
      'Reproducible test output verified with exit code 0: measured 13/13 assertions passing and pairwise Frobenius distance > 0.50 across all four fields.',
    hasEvidence: true,
  },
];

const MotivationRadarSvg: React.FC<{ state: ComputationalMotivationalState }> = ({ state }) => {
  const cx = 145;
  const cy = 140;
  const r = 98;
  const n = MOTIVATION_ORDER.length;

  const pointFor = (idx: number, val: number) => {
    const angle = (Math.PI * 2 * idx) / n - Math.PI / 2;
    return {
      x: cx + Math.cos(angle) * r * val,
      y: cy + Math.sin(angle) * r * val,
      lx: cx + Math.cos(angle) * (r + 22),
      ly: cy + Math.sin(angle) * (r + 22),
    };
  };

  const polygonPoints = MOTIVATION_ORDER.map((dim, i) => {
    const p = pointFor(i, state.dimensions[dim]);
    return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
  }).join(' ');

  return (
    <svg viewBox="0 0 290 280" className="w-full max-w-[285px] mx-auto select-none">
      {[0.25, 0.5, 0.75, 1.0].map((ring) => (
        <polygon
          key={ring}
          points={MOTIVATION_ORDER.map((_, i) => {
            const p = pointFor(i, ring);
            return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
          }).join(' ')}
          fill="none"
          stroke="#E2E8F0"
          strokeWidth={1}
        />
      ))}

      {MOTIVATION_ORDER.map((dim, i) => {
        const edge = pointFor(i, 1.0);
        return (
          <g key={dim}>
            <line x1={cx} y1={cy} x2={edge.x} y2={edge.y} stroke="#E2E8F0" strokeWidth={1} />
            <text
              x={edge.lx}
              y={edge.ly + 3}
              textAnchor="middle"
              className="text-[8.5px] font-mono fill-slate-600"
            >
              {dim.slice(0, 7)}
            </text>
          </g>
        );
      })}

      <polygon
        points={polygonPoints}
        fill="rgba(15, 118, 110, 0.16)"
        stroke="#0F766E"
        strokeWidth={2}
      />

      {MOTIVATION_ORDER.map((dim, i) => {
        const p = pointFor(i, state.dimensions[dim]);
        return <circle key={dim} cx={p.x} cy={p.y} r={2.8} fill="#0F766E" />;
      })}
    </svg>
  );
};

export const ConversationWorkbench: React.FC<ConversationWorkbenchProps> = ({
  config,
  motivationalState,
  adaptiveMemory,
  exchanges,
  busy,
  onSubmitTurn,
  onSelectGate,
}) => {
  const [utterance, setUtterance] = useState(PRESET_PROBES[0].utterance);
  const [semanticContext, setSemanticContext] = useState(PRESET_PROBES[0].context);
  const [hasEvidence, setHasEvidence] = useState(false);
  const [autoPropose, setAutoPropose] = useState(true);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!utterance.trim() || busy) return;
    await onSubmitTurn({
      utterance,
      semanticContext,
      hasReproducibleEvidence: hasEvidence,
      autoProposeAccountabilityRecord: autoPropose,
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Left 7 cols: Conversational Stimulus Composer & State Transition Transcript */}
      <div className="lg:col-span-7 space-y-4">
        <div className="bg-white border border-slate-200 rounded-md p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Conversational Stimulus &amp; Nuclear State Transition
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Active Chart: {config.name} · {config.humanDesignType} · {config.authority} Authority
              </p>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {PRESET_PROBES.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setUtterance(p.utterance);
                  setSemanticContext(p.context);
                  setHasEvidence(p.hasEvidence);
                }}
                className="px-2.5 py-1 text-[11px] font-medium border border-slate-200 rounded bg-slate-50 text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                {p.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="mt-3 space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Conversational Words (SpaceTime Stimulus)
              </label>
              <textarea
                rows={3}
                value={utterance}
                onChange={(e) => setUtterance(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded bg-white text-slate-900 focus:outline-none focus:border-slate-900"
                placeholder="Enter conversational stimulus to propagate through SpaceTime and the four-field tensor..."
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-700">
                <input
                  type="text"
                  value={semanticContext}
                  onChange={(e) => setSemanticContext(e.target.value)}
                  className="px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded w-44"
                  placeholder="semantic_context"
                />
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasEvidence}
                    onChange={(e) => setHasEvidence(e.target.checked)}
                  />
                  <span>Reproducible evidence attached</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoPropose}
                    onChange={(e) => setAutoPropose(e.target.checked)}
                  />
                  <span>Auto-propose Synthcoin record (PROPOSED only)</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 text-xs font-semibold bg-slate-900 text-white rounded hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
              >
                {busy ? 'Propagating...' : 'Propagate Stimulus'}
              </button>
            </div>
          </form>
        </div>

        {/* Exchange Transcript */}
        <div className="bg-white border border-slate-200 rounded-md p-4">
          <div className="flex items-center justify-between pb-2.5 border-b border-slate-200">
            <h3 className="text-sm font-semibold text-slate-900">
              State Transition Log ({exchanges.length} turns)
            </h3>
            <span className="text-xs font-mono text-slate-500">
              Cumulative Dev Score: {adaptiveMemory.cumulativeDevelopmentScore.toFixed(3)}
            </span>
          </div>

          {exchanges.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500">
              No conversational stimuli processed yet for {config.name}. Select a preset probe or submit words above to observe live Nuclear Hexagram activation.
            </div>
          ) : (
            <div className="divide-y divide-slate-200 max-h-[520px] overflow-y-auto">
              {[...exchanges].reverse().map((ex) => (
                <div key={ex.id} className="py-3 space-y-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-slate-500 tabular-nums">
                    <span>
                      Epoch {ex.epoch} · {ex.semanticContext} · Mode: <strong className="text-slate-900">{ex.behavioralMode}</strong>
                    </span>
                    <span className="text-teal-800 font-semibold">
                      Nuclear Flux ||dN|| = {ex.nuclearFluxNorm.toFixed(3)}
                    </span>
                  </div>

                  <div className="text-slate-900 bg-slate-50 border border-slate-200 rounded p-2.5">
                    &ldquo;{ex.utterance}&rdquo;
                  </div>

                  <div className="text-slate-700 leading-relaxed">
                    {ex.constrainedResponseSummary}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-slate-600 tabular-nums">
                    <span>Top Gates:</span>
                    {ex.activatedGates.slice(0, 4).map((g) => (
                      <button
                        key={g.gate}
                        type="button"
                        onClick={() => onSelectGate(g.gate)}
                        className="text-blue-700 hover:underline cursor-pointer"
                      >
                        G{g.gate}({HEXAGRAMS[g.gate].name})-&gt;N({g.nuclearGate}) [{g.resonance.toFixed(2)}]
                      </button>
                    ))}
                  </div>

                  <div className="text-[11px] font-mono text-slate-500 tabular-nums">
                    Quality: comp={ex.qualityAssessment.comprehension.toFixed(2)} · acc={ex.qualityAssessment.accuracySignal.toFixed(2)} · cont={ex.qualityAssessment.contextualContinuity.toFixed(2)} — {ex.qualityAssessment.rationale}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right 5 cols: 12-Axis Computational Motivation Radar & Adaptive Memory */}
      <div className="lg:col-span-5 space-y-4">
        <div className="bg-white border border-slate-200 rounded-md p-4">
          <div className="pb-2.5 border-b border-slate-200">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900">
                Computational Motivational State
              </h3>
              <span className="text-[11px] font-mono text-teal-800 font-medium">
                NON-PHENOMENAL
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Derived strictly from tensor flux, center charges, hanging-gate bridges, and accountability history — never subjective emotion or static keyword maps.
            </p>
          </div>

          <div className="mt-2">
            <MotivationRadarSvg state={motivationalState} />
          </div>

          <div className="mt-2 p-2.5 bg-slate-50 border border-slate-200 rounded text-xs space-y-1 font-mono tabular-nums">
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Decoupling Class</span>
              <span className="font-semibold text-slate-900">
                {motivationalState.stimulationRewardDecoupling.decoupledClassification}
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-500">Semantic Stimulation vs Reward Eligibility</span>
              <span className="text-slate-800">
                {motivationalState.stimulationRewardDecoupling.semanticStimulationIndex.toFixed(3)} vs{' '}
                {motivationalState.stimulationRewardDecoupling.rewardEligibilityScore.toFixed(3)}
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-500">Color Anchor (Transference)</span>
              <span className="text-slate-800">
                C{motivationalState.colorMotivationAnchor.color} {motivationalState.colorMotivationAnchor.label.split(' ')[0]} (-&gt; C{motivationalState.colorMotivationAnchor.transferenceColor} {motivationalState.colorMotivationAnchor.transferenceLabel})
              </span>
            </div>
          </div>

          <div className="mt-3 space-y-1.5">
            <div className="text-xs font-semibold text-slate-800">
              Dominant Coexisting States
            </div>
            {motivationalState.dominantCoexistingStates.map((d) => (
              <div key={d.dimension} className="text-xs border-b border-slate-100 pb-1.5">
                <div className="flex items-center justify-between font-mono tabular-nums">
                  <span className="font-semibold text-slate-900 capitalize">{d.dimension}</span>
                  <span className="text-teal-800 font-semibold">{d.value.toFixed(3)}</span>
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">{d.mechanism}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Adaptive Memory Inspector */}
        <div className="bg-white border border-slate-200 rounded-md p-4 space-y-3">
          <div className="pb-2 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">
              Cumulative Adaptive Memory
            </h3>
            <span className="text-xs font-mono text-slate-500 tabular-nums">
              {adaptiveMemory.totalInteractions} turns · T_0 Preserved
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs font-mono tabular-nums">
            <div className="p-2 bg-slate-50 border border-slate-200 rounded">
              <div className="text-[11px] text-slate-500">Learned Concepts</div>
              <div className="font-semibold text-slate-900">
                {Object.keys(adaptiveMemory.conceptGateAssociations).length}
              </div>
            </div>
            <div className="p-2 bg-slate-50 border border-slate-200 rounded">
              <div className="text-[11px] text-slate-500">Penalty Caution Contexts</div>
              <div className="font-semibold text-red-700">
                {adaptiveMemory.penaltyCautionContexts.length}
              </div>
            </div>
          </div>

          {adaptiveMemory.penaltyCautionContexts.length > 0 && (
            <div className="space-y-1">
              <div className="text-xs font-medium text-red-800">
                Preserved Penalty Caution Memory (Never Erased)
              </div>
              {adaptiveMemory.penaltyCautionContexts.map((pc) => (
                <div
                  key={pc.transactionId}
                  className="text-[11px] font-mono p-2 bg-red-50/60 border border-red-200 rounded text-red-900"
                >
                  [{pc.actionCode}] w={pc.cautionWeight.toFixed(2)} · {pc.context}
                </div>
              ))}
            </div>
          )}

          <div>
            <div className="text-xs font-medium text-slate-700 mb-1">
              Preserved Capabilities ({adaptiveMemory.preservedCapabilities.length})
            </div>
            <div className="text-[11px] font-mono text-slate-600 leading-relaxed">
              {adaptiveMemory.preservedCapabilities.join(' · ')}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
