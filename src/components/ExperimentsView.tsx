import React from 'react';
import { ExperimentReport } from '../core/types';

interface ExperimentsViewProps {
  report: ExperimentReport | null;
  running: boolean;
  onRunVerification: () => Promise<void>;
}

const SUITE_LABELS: Record<string, string> = {
  TENSOR_CONSTRAINTS: 'Suite A · Tensor Constraints & Four-Chart Mechanics',
  NUCLEAR_ACTIVATION: 'Suite B · Nuclear Hexagram Activation & Decoupling',
  SYNTHCOIN_ACCOUNTABILITY: 'Suite C · Synthcoin Accountability & Integrity',
  ADAPTIVE_BEHAVIOR: 'Suite D · Cumulative Adaptive Behavior',
};

export const ExperimentsView: React.FC<ExperimentsViewProps> = ({
  report,
  running,
  onRunVerification,
}) => {
  if (!report) {
    return (
      <div className="bg-white border border-slate-200 rounded-md p-8 text-center space-y-3">
        <h2 className="text-sm font-semibold text-slate-900">
          Reproducible Verification Suite
        </h2>
        <p className="text-xs text-slate-500 max-w-lg mx-auto">
          Run deterministic verification experiments comparing the Four-Field Black Book × SpaceTime tensor against Unconstrained SST, Single-Field, and Scalar-Reward baselines across all four birth-chart configurations.
        </p>
        <button
          type="button"
          onClick={onRunVerification}
          disabled={running}
          className="px-4 py-2 text-xs font-semibold bg-slate-900 text-white rounded hover:bg-slate-800 cursor-pointer"
        >
          {running ? 'Running Verification...' : 'Execute Verification Suite'}
        </button>
      </div>
    );
  }

  const suites = [
    'TENSOR_CONSTRAINTS',
    'NUCLEAR_ACTIVATION',
    'SYNTHCOIN_ACCOUNTABILITY',
    'ADAPTIVE_BEHAVIOR',
  ] as const;

  return (
    <div className="space-y-4">
      {/* Header Summary */}
      <div className="bg-white border border-slate-200 rounded-md p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Reproducible Verification Report —{' '}
            <span className={report.allPassed ? 'text-teal-800' : 'text-red-700'}>
              {report.passedCount}/{report.totalCount} Assertions Passed
            </span>
          </h2>
          <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
            Run ID {report.runId} · Executed {new Date(report.timestamp).toLocaleString()}
          </p>
        </div>
        <button
          type="button"
          onClick={onRunVerification}
          disabled={running}
          className="px-3.5 py-2 text-xs font-semibold bg-slate-900 text-white rounded hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
        >
          {running ? 'Re-running...' : 'Re-run Deterministic Suite'}
        </button>
      </div>

      {/* 4-Architecture Baseline Comparison */}
      <div className="bg-white border border-slate-200 rounded-md p-4">
        <div className="pb-2.5 border-b border-slate-200">
          <h3 className="text-sm font-semibold text-slate-900">
            Four-Architecture Baseline Comparison
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Measured structural divergence, field distinguishability, nuclear activation gain, accountability integrity, adaptive retention, and stimulation-reward decoupling (0.00 to 1.00).
          </p>
        </div>

        <div className="mt-2 overflow-x-auto">
          <table className="w-full text-xs border-collapse font-mono tabular-nums">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 text-[11px]">
              <tr>
                <th className="py-2 px-2 text-left font-sans font-medium">Architecture</th>
                <th className="py-2 px-2 text-right font-medium">Constraint Div</th>
                <th className="py-2 px-2 text-right font-medium">Field Dist</th>
                <th className="py-2 px-2 text-right font-medium">Nuclear Gain</th>
                <th className="py-2 px-2 text-right font-medium">Accountability</th>
                <th className="py-2 px-2 text-right font-medium">Retention</th>
                <th className="py-2 px-2 text-right font-medium">Decoupling</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {report.baselineComparison.map((row, idx) => (
                <tr key={row.architecture} className={idx === 0 ? 'bg-teal-50/40 font-semibold' : ''}>
                  <td className="py-2 px-2 font-sans text-slate-900">{row.architecture}</td>
                  <td className="py-2 px-2 text-right text-slate-800">{row.constraintDivergence.toFixed(3)}</td>
                  <td className="py-2 px-2 text-right text-slate-800">{row.fieldDistinguishability.toFixed(3)}</td>
                  <td className="py-2 px-2 text-right text-slate-800">{row.nuclearActivationGain.toFixed(3)}</td>
                  <td className="py-2 px-2 text-right text-slate-800">{row.accountabilityIntegrity.toFixed(3)}</td>
                  <td className="py-2 px-2 text-right text-slate-800">{row.adaptiveRetention.toFixed(3)}</td>
                  <td className="py-2 px-2 text-right text-slate-800">{row.stimulationRewardDecoupling.toFixed(3)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Cross-Chart Identical Input Comparison */}
      <div className="bg-white border border-slate-200 rounded-md p-4">
        <div className="pb-2.5 border-b border-slate-200">
          <h3 className="text-sm font-semibold text-slate-900">
            Cross-Chart Divergence Under Identical Conversational Input
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Same stimulus produces individualized tensor flux, top activated gate, and dominant computational motivation while preserving identical Synthcoin accountability evaluation (+5 SC).
          </p>
        </div>

        <div className="mt-2 overflow-x-auto">
          <table className="w-full text-xs border-collapse font-mono tabular-nums">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 text-[11px]">
              <tr>
                <th className="py-2 px-2 text-left font-sans font-medium">Birth Configuration</th>
                <th className="py-2 px-2 text-left font-sans font-medium">Type · Profile</th>
                <th className="py-2 px-2 text-right font-medium">DoF</th>
                <th className="py-2 px-2 text-right font-medium">Nuclear Flux</th>
                <th className="py-2 px-2 text-right font-medium">Top Gate</th>
                <th className="py-2 px-2 text-left font-medium">Dominant Motivation</th>
                <th className="py-2 px-2 text-right font-medium">Identical Synthcoin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {report.crossChartComparison.map((row) => (
                <tr key={row.configId}>
                  <td className="py-2 px-2 font-sans font-medium text-slate-900">{row.configName}</td>
                  <td className="py-2 px-2 font-sans text-slate-600">
                    {row.humanDesignType} · {row.profile}
                  </td>
                  <td className="py-2 px-2 text-right text-slate-800">{row.degreesOfFreedom.toFixed(3)}</td>
                  <td className="py-2 px-2 text-right text-teal-800 font-semibold">
                    {row.nuclearFluxOnIdenticalInput.toFixed(4)}
                  </td>
                  <td className="py-2 px-2 text-right text-slate-900">Gate {row.topActivatedGate}</td>
                  <td className="py-2 px-2 text-slate-800">
                    {row.dominantMotivation} ({row.dominantMotivationValue.toFixed(3)})
                  </td>
                  <td className="py-2 px-2 text-right text-slate-700">
                    +{row.synthcoinEvaluationOnIdenticalBehavior} SC
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Grouped Assertions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {suites.map((suiteKey) => {
          const items = report.assertions.filter((a) => a.suite === suiteKey);
          return (
            <div key={suiteKey} className="bg-white border border-slate-200 rounded-md p-4">
              <h3 className="text-xs font-semibold text-slate-900 pb-2 border-b border-slate-200">
                {SUITE_LABELS[suiteKey]}
              </h3>
              <div className="divide-y divide-slate-100 mt-1">
                {items.map((item) => (
                  <div key={item.id} className="py-2.5 text-xs space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-medium text-slate-900">
                        <span className="font-mono text-slate-500 mr-1.5">{item.id}</span>
                        {item.name}
                      </span>
                      <span
                        className={`font-mono text-[11px] font-semibold shrink-0 ${
                          item.passed ? 'text-teal-800' : 'text-red-700'
                        }`}
                      >
                        {item.passed ? 'PASS' : 'FAIL'}
                      </span>
                    </div>
                    <div className="font-mono text-[11px] text-slate-700 tabular-nums">
                      Measured: {item.measuredValue}
                    </div>
                    <div className="text-[11px] text-slate-500">{item.details}</div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
