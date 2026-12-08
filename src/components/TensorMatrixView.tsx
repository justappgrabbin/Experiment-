import React, { useState } from 'react';
import { HEXAGRAMS } from '../core/blackBookData';
import {
  BirthChartConfiguration,
  FourFieldTensorState,
  SpaceTimeGraphSnapshot,
  STTypeName,
  TensorFieldId,
} from '../core/types';

interface TensorMatrixViewProps {
  config: BirthChartConfiguration;
  tensor: FourFieldTensorState;
  spaceTime: SpaceTimeGraphSnapshot;
  constraintImpact: { meanRawWeight: number; meanConstrainedWeight: number; attenuationRatio: number };
  selectedGate: number | null;
  onSelectGate: (gate: number) => void;
  onQuerySpaceTime: (query: string) => void;
}

const FIELD_ORDER: Array<{ id: TensorFieldId; short: string; color: string }> = [
  { id: 'PERSONALITY_CRYSTAL', short: 'Personality Crystal', color: '#0F172A' },
  { id: 'DESIGN_CRYSTAL', short: 'Design Crystal', color: '#B91C1C' },
  { id: 'MAGNETIC_MONOPOLE', short: 'Magnetic Monopole', color: '#1D4ED8' },
  { id: 'NUCLEAR_ACTIVATION', short: 'Nuclear Activation', color: '#0F766E' },
];

const ST_NAMES: STTypeName[] = ['FOLLOWS', 'CONTAINS', 'EXPRESSES', 'NEAR'];

function intensityFill(value: number, fieldId: TensorFieldId): string {
  const norm = Math.min(1, value / 2.2);
  if (norm < 0.03) return 'rgba(241, 245, 249, 0.9)';
  if (fieldId === 'PERSONALITY_CRYSTAL') return `rgba(15, 23, 42, ${0.12 + norm * 0.85})`;
  if (fieldId === 'DESIGN_CRYSTAL') return `rgba(185, 28, 28, ${0.12 + norm * 0.85})`;
  if (fieldId === 'MAGNETIC_MONOPOLE') return `rgba(29, 78, 216, ${0.12 + norm * 0.85})`;
  return `rgba(15, 118, 110, ${0.12 + norm * 0.85})`;
}

export const TensorMatrixView: React.FC<TensorMatrixViewProps> = ({
  tensor,
  spaceTime,
  constraintImpact,
  selectedGate,
  onSelectGate,
  onQuerySpaceTime,
}) => {
  const [activeField, setActiveField] = useState<TensorFieldId>('NUCLEAR_ACTIVATION');
  const [sstQuery, setSstQuery] = useState('');

  const activeMatrix = tensor.fields[activeField];
  const activeSummary = tensor.fieldSummaries[activeField];

  return (
    <div className="space-y-4">
      {/* Four-Field Tensor Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {FIELD_ORDER.map((f) => {
          const s = tensor.fieldSummaries[f.id];
          const isSelected = activeField === f.id;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setActiveField(f.id)}
              className={`text-left p-3 rounded-md border transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-900 border-slate-200 hover:border-slate-400'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold">{f.short}</span>
                <span
                  className={`font-mono text-xs tabular-nums ${
                    isSelected ? 'text-slate-300' : 'text-slate-500'
                  }`}
                >
                  ||F|| {s.frobeniusNorm.toFixed(2)}
                </span>
              </div>
              <div
                className={`text-[11px] mt-1 font-mono tabular-nums ${
                  isSelected ? 'text-slate-300' : 'text-slate-500'
                }`}
              >
                {s.activeGateCount}/64 gates · Sparsity {(s.sparsityRatio * 100).toFixed(0)}%
              </div>
              <div
                className={`text-[11px] mt-1 font-mono truncate ${
                  isSelected ? 'text-teal-300' : 'text-slate-600'
                }`}
              >
                Top: {s.dominantGates.slice(0, 3).map((d) => `G${d.gate}`).join(' · ')}
              </div>
            </button>
          );
        })}
      </div>

      {/* 4 STTypes x 64 Gates Heatmap for Selected Field */}
      <div className="bg-white border border-slate-200 rounded-md p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              {activeSummary.label} — 4 STTypes × 64 Gates Tensor Slice
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
              Epoch {tensor.epoch} · Primary STTypes: {activeSummary.primarySTTypes.join(', ')} · Nuclear Attractors: Q1={(tensor.nuclearAttractorLoad['1'] * 100).toFixed(0)}% · K2={(tensor.nuclearAttractorLoad['2'] * 100).toFixed(0)}% · G63={(tensor.nuclearAttractorLoad['63'] * 100).toFixed(0)}% · G64={(tensor.nuclearAttractorLoad['64'] * 100).toFixed(0)}%
            </p>
          </div>
          <div className="text-xs font-mono text-slate-600 tabular-nums">
            DoF {tensor.constraints.degreesOfFreedom.toFixed(2)} · Admissibility {(tensor.constraints.admissibilityRatio * 100).toFixed(0)}% · Motor-&gt;Throat {tensor.constraints.motorToThroatConductance.toFixed(2)}
          </div>
        </div>

        <div className="mt-3 overflow-x-auto">
          <div className="min-w-[680px]">
            <div className="grid grid-cols-[90px_repeat(64,minmax(8px,1fr))] gap-px mb-1">
              <div className="text-[10px] font-mono text-slate-400">STType \ Gate</div>
              {Array.from({ length: 64 }, (_, i) => (
                <div
                  key={i}
                  className={`text-[8px] font-mono text-center tabular-nums ${
                    selectedGate === i + 1 ? 'text-blue-700 font-bold' : 'text-slate-400'
                  }`}
                >
                  {(i + 1) % 8 === 0 || i === 0 ? i + 1 : ''}
                </div>
              ))}
            </div>

            {ST_NAMES.map((stName, stIdx) => (
              <div
                key={stName}
                className="grid grid-cols-[90px_repeat(64,minmax(8px,1fr))] gap-px mb-1 items-center"
              >
                <div className="text-[11px] font-mono text-slate-700 pr-2 flex items-center justify-between">
                  <span>{stName}</span>
                </div>
                {activeMatrix[stIdx].map((val, gIdx) => {
                  const gate = gIdx + 1;
                  const isSel = selectedGate === gate;
                  return (
                    <button
                      key={gate}
                      type="button"
                      onClick={() => onSelectGate(gate)}
                      title={`Gate ${gate} (${HEXAGRAMS[gate].name}) · ${stName}: ${val.toFixed(3)} · N(${gate})=${HEXAGRAMS[gate].nuclearGate}`}
                      style={{ backgroundColor: intensityFill(val, activeField) }}
                      className={`h-5 w-full rounded-[1px] cursor-pointer transition-transform ${
                        isSel ? 'ring-2 ring-blue-600 z-10' : 'hover:ring-1 hover:ring-slate-500'
                      }`}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {/* Structural Constraints & Pairwise Field Distinguishability */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-4 pt-4 border-t border-slate-200">
          <div>
            <h4 className="text-xs font-semibold text-slate-800 mb-2">
              Black Book Structural Constraints (Live)
            </h4>
            <div className="grid grid-cols-2 gap-2 text-xs font-mono tabular-nums">
              <div className="p-2 bg-slate-50 border border-slate-200 rounded">
                <div className="text-slate-500 text-[11px]">SST Attenuation Ratio</div>
                <div className="text-slate-900 font-semibold mt-0.5">
                  {constraintImpact.attenuationRatio.toFixed(4)}{' '}
                  <span className="text-slate-400 font-normal">
                    ({constraintImpact.meanConstrainedWeight.toFixed(2)}/{constraintImpact.meanRawWeight.toFixed(2)})
                  </span>
                </div>
              </div>
              <div className="p-2 bg-slate-50 border border-slate-200 rounded">
                <div className="text-slate-500 text-[11px]">Split Bridge Friction</div>
                <div className="text-slate-900 font-semibold mt-0.5">
                  {tensor.constraints.splitBridgeFriction.toFixed(3)}
                </div>
              </div>
              <div className="p-2 bg-slate-50 border border-slate-200 rounded">
                <div className="text-slate-500 text-[11px]">Open Center Amplification</div>
                <div className="text-slate-900 font-semibold mt-0.5">
                  {tensor.constraints.openCenterAmplification.toFixed(3)}
                </div>
              </div>
              <div className="p-2 bg-slate-50 border border-slate-200 rounded">
                <div className="text-slate-500 text-[11px]">Variable Bias (-L / +R)</div>
                <div className="text-slate-900 font-semibold mt-0.5">
                  {tensor.constraints.variableCognitionBias >= 0 ? '+' : ''}
                  {tensor.constraints.variableCognitionBias.toFixed(3)}
                </div>
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-semibold text-slate-800 mb-2">
              Pairwise Field Distinguishability (Frobenius Distance &amp; Cosine Coupling)
            </h4>
            <div className="overflow-x-auto border border-slate-200 rounded">
              <table className="w-full text-[11px] font-mono tabular-nums border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="py-1.5 px-2 text-left">Field Pair</th>
                    <th className="py-1.5 px-2 text-right">d_F (Dist)</th>
                    <th className="py-1.5 px-2 text-right">Cosine</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {Object.entries(tensor.constraints.fieldDistinguishability).map(([pair, dist]) => {
                    const [a, b] = pair.split('__') as [TensorFieldId, TensorFieldId];
                    const cos = tensor.constraints.crossFieldCoupling[a]?.[b] ?? 0;
                    const shortName = (id: TensorFieldId) =>
                      id === 'PERSONALITY_CRYSTAL'
                        ? 'Personality'
                        : id === 'DESIGN_CRYSTAL'
                        ? 'Design'
                        : id === 'MAGNETIC_MONOPOLE'
                        ? 'Monopole'
                        : 'Nuclear';
                    return (
                      <tr key={pair}>
                        <td className="py-1 px-2 text-slate-800">
                          {shortName(a)} &lt;-&gt; {shortName(b)}
                        </td>
                        <td className="py-1 px-2 text-right font-semibold text-slate-900">
                          {dist.toFixed(3)}
                        </td>
                        <td className="py-1 px-2 text-right text-slate-600">
                          {cos.toFixed(3)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* SpaceTime Semantics (SST) Graph & Authentic N4L Excerpt */}
      <div className="bg-white border border-slate-200 rounded-md p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              SpaceTime Semantic Graph (Mark Burgess SST · N4L)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
              {spaceTime.stats.totalNodes} nodes · {spaceTime.stats.totalLinks} links (FOLLOWS {spaceTime.stats.bySTType.FOLLOWS} · CONTAINS {spaceTime.stats.bySTType.CONTAINS} · EXPRESSES {spaceTime.stats.bySTType.EXPRESSES} · NEAR {spaceTime.stats.bySTType.NEAR})
            </p>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onQuerySpaceTime(sstQuery);
            }}
            className="flex items-center gap-1.5"
          >
            <input
              type="text"
              value={sstQuery}
              onChange={(e) => setSstQuery(e.target.value)}
              placeholder="Filter gate, concept, or center..."
              className="px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white text-slate-900 w-52 focus:outline-none focus:border-slate-900"
            />
            <button
              type="submit"
              className="px-3 py-1.5 text-xs font-medium bg-slate-900 text-white rounded hover:bg-slate-800 cursor-pointer"
            >
              Query SST
            </button>
          </form>
        </div>

        <pre className="mt-3 p-3 bg-slate-950 text-slate-100 rounded text-[11px] font-mono overflow-x-auto max-h-56 leading-relaxed">
          {spaceTime.n4lExcerpt}
        </pre>
      </div>
    </div>
  );
};
