import React, { useState } from 'react';
import { CENTER_IDS, CENTERS, CHANNELS, HEXAGRAMS } from '../core/blackBookData';
import {
  BirthChartConfiguration,
  CenterId,
  ChartSystem,
  FourFieldTensorState,
} from '../core/types';

interface BodyGraphSvgProps {
  config: BirthChartConfiguration;
  tensor: FourFieldTensorState;
  selectedGate: number | null;
  onSelectGate: (gate: number) => void;
}

const CHART_TABS: Array<{ id: ChartSystem; short: string; symbolic: string }> = [
  { id: 'TROPICAL_FUXI', short: 'Tropical', symbolic: 'Fu Xi' },
  { id: 'SIDEREAL_FAGAN_MAWANGDUI', short: 'Sidereal Fagan', symbolic: 'Mawangdui' },
  { id: 'DRACONIC_MEAN_KINGWEN', short: 'Draconic Mean', symbolic: 'King Wen' },
  { id: 'DRACONIC_TRUE_TZOLKIN', short: 'Draconic True', symbolic: "Tzolk'in" },
];

function renderCenterShape(
  cid: CenterId,
  x: number,
  y: number,
  fill: string,
  stroke: string
): React.ReactNode {
  const shape = CENTERS[cid].shape;
  switch (shape) {
    case 'triangle-up':
      return (
        <polygon
          points={`${x},${y - 26} ${x - 28},${y + 20} ${x + 28},${y + 20}`}
          fill={fill}
          stroke={stroke}
          strokeWidth={1.6}
        />
      );
    case 'triangle-down':
      return (
        <polygon
          points={`${x - 28},${y - 20} ${x + 28},${y - 20} ${x},${y + 26}`}
          fill={fill}
          stroke={stroke}
          strokeWidth={1.6}
        />
      );
    case 'triangle-right':
      return (
        <polygon
          points={`${x - 22},${y - 24} ${x + 26},${y} ${x - 22},${y + 24}`}
          fill={fill}
          stroke={stroke}
          strokeWidth={1.6}
        />
      );
    case 'triangle-left':
      return (
        <polygon
          points={`${x + 22},${y - 24} ${x - 26},${y} ${x + 22},${y + 24}`}
          fill={fill}
          stroke={stroke}
          strokeWidth={1.6}
        />
      );
    case 'diamond':
      return (
        <polygon
          points={`${x},${y - 28} ${x + 28},${y} ${x},${y + 28} ${x - 28},${y}`}
          fill={fill}
          stroke={stroke}
          strokeWidth={1.6}
        />
      );
    case 'square':
    default:
      return (
        <rect
          x={x - 24}
          y={y - 22}
          width={48}
          height={44}
          rx={3}
          fill={fill}
          stroke={stroke}
          strokeWidth={1.6}
        />
      );
  }
}

export const BodyGraphSvg: React.FC<BodyGraphSvgProps> = ({
  config,
  tensor,
  selectedGate,
  onSelectGate,
}) => {
  const [chartView, setChartView] = useState<ChartSystem>('TROPICAL_FUXI');
  const layer = config.charts[chartView];

  const pGates = new Set(
    layer.activations.filter((a) => a.aspect === 'PERSONALITY').map((a) => a.address.gate)
  );
  const dGates = new Set(
    layer.activations.filter((a) => a.aspect === 'DESIGN').map((a) => a.address.gate)
  );
  const definedChannelSet = new Set(layer.definedChannels);
  const definedCenterSet = new Set(layer.definedCenters);
  const topNuclearSet = new Set(
    tensor.fieldSummaries.NUCLEAR_ACTIVATION.dominantGates.slice(0, 5).map((d) => d.gate)
  );

  // Offset parallel channels between identical center pairs so all 36 channels remain visually legible
  const pairGroups = new Map<string, string[]>();
  for (const ch of CHANNELS) {
    const key = [ch.centerA, ch.centerB].sort().join('--');
    const arr = pairGroups.get(key) ?? [];
    arr.push(ch.id);
    pairGroups.set(key, arr);
  }

  return (
    <div className="bg-white border border-slate-200 rounded-md flex flex-col">
      <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Four-Chart BodyGraph Topology
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            {config.humanDesignType} · {config.authority} Authority · Profile {config.profile} · {config.definitionType} Def
          </p>
        </div>
        <div className="flex border border-slate-200 rounded overflow-hidden text-xs">
          {CHART_TABS.map((t) => {
            const active = chartView === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setChartView(t.id)}
                className={`px-2.5 py-1.5 font-medium transition-colors border-r last:border-r-0 border-slate-200 cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {t.short}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        {/* Left: Schematic BodyGraph SVG */}
        <div className="lg:col-span-6 p-3 flex flex-col items-center justify-center bg-slate-50/40">
          <div className="w-full flex items-center justify-between text-[11px] font-mono text-slate-500 px-1 mb-1">
            <span>{layer.label} ({layer.symbolicSystem})</span>
            <span className="tabular-nums">Offset {layer.offsetDegrees.toFixed(2)}°</span>
          </div>

          <svg
            viewBox="0 0 400 520"
            className="w-full max-w-[340px] h-auto select-none"
            role="img"
            aria-label="Human Design Black Book 9-Center 36-Channel BodyGraph"
          >
            {/* 36 Channels */}
            {CHANNELS.map((ch) => {
              const cA = CENTERS[ch.centerA];
              const cB = CENTERS[ch.centerB];
              const pairKey = [ch.centerA, ch.centerB].sort().join('--');
              const siblings = pairGroups.get(pairKey) ?? [ch.id];
              const idx = siblings.indexOf(ch.id);
              const shift = (idx - (siblings.length - 1) / 2) * 9;

              const dx = cB.x - cA.x;
              const dy = cB.y - cA.y;
              const len = Math.hypot(dx, dy) || 1;
              const nx = (-dy / len) * shift;
              const ny = (dx / len) * shift;

              const x1 = cA.x + nx;
              const y1 = cA.y + ny;
              const x2 = cB.x + nx;
              const y2 = cB.y + ny;
              const mx = (x1 + x2) / 2;
              const my = (y1 + y2) / 2;

              const isDefined = definedChannelSet.has(ch.id);
              const hasA = pGates.has(ch.gateA) || dGates.has(ch.gateA);
              const hasB = pGates.has(ch.gateB) || dGates.has(ch.gateB);

              const colorForGate = (g: number) => {
                const p = pGates.has(g);
                const d = dGates.has(g);
                if (p && d) return '#0F766E'; // 5-of-5 PW+DW Teal
                if (p) return '#0F172A'; // Personality Black
                if (d) return '#B91C1C'; // Design Red
                return '#CBD5E1';
              };

              const isSelected = selectedGate === ch.gateA || selectedGate === ch.gateB;

              return (
                <g key={ch.id}>
                  {/* Half A (Center A -> Midpoint) */}
                  <line
                    x1={x1}
                    y1={y1}
                    x2={mx}
                    y2={my}
                    stroke={colorForGate(ch.gateA)}
                    strokeWidth={isSelected ? 4.5 : isDefined ? 3.2 : hasA ? 2.4 : 1.1}
                    strokeOpacity={isDefined || hasA ? 0.95 : 0.45}
                    className="cursor-pointer"
                    onClick={() => onSelectGate(ch.gateA)}
                  />
                  {/* Half B (Midpoint -> Center B) */}
                  <line
                    x1={mx}
                    y1={my}
                    x2={x2}
                    y2={y2}
                    stroke={colorForGate(ch.gateB)}
                    strokeWidth={isSelected ? 4.5 : isDefined ? 3.2 : hasB ? 2.4 : 1.1}
                    strokeOpacity={isDefined || hasB ? 0.95 : 0.45}
                    className="cursor-pointer"
                    onClick={() => onSelectGate(ch.gateB)}
                  />
                </g>
              );
            })}

            {/* 9 Centers */}
            {CENTER_IDS.map((cid) => {
              const c = CENTERS[cid];
              const isDef = definedCenterSet.has(cid);
              const charge = tensor.centerCharge[cid] ?? 0;
              const fill = isDef
                ? cid === 'G'
                  ? '#FEF3C7'
                  : cid === 'SACRAL'
                  ? '#FEE2E2'
                  : cid === 'SOLAR_PLEXUS'
                  ? '#FFEDD5'
                  : '#E0F2FE'
                : '#FFFFFF';
              const stroke = isDef ? '#0F172A' : '#94A3B8';

              return (
                <g key={cid}>
                  {renderCenterShape(cid, c.x, c.y, fill, stroke)}
                  <text
                    x={c.x}
                    y={c.y - 2}
                    textAnchor="middle"
                    className="text-[8.5px] font-semibold fill-slate-900 pointer-events-none"
                  >
                    {cid === 'SOLAR_PLEXUS' ? 'SOLAR P.' : cid}
                  </text>
                  <text
                    x={c.x}
                    y={c.y + 10}
                    textAnchor="middle"
                    className="text-[8px] font-mono fill-slate-600 pointer-events-none tabular-nums"
                  >
                    {charge.toFixed(2)}
                  </text>
                </g>
              );
            })}
          </svg>

          <div className="w-full pt-2 mt-1 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 font-mono">
            <span>Black: Personality</span>
            <span>Red: Design 88°</span>
            <span>Teal: Both (5/5 JUT)</span>
          </div>
        </div>

        {/* Right: Planetary Substructure & Four-Chart Coordinates */}
        <div className="lg:col-span-6 p-3 flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="border border-slate-200 rounded p-2 bg-slate-50/60">
              <div className="text-[11px] text-slate-500">Tropical Sun Anchor</div>
              <div className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                {config.tropicalPersonalitySunLongitude.toFixed(2)}° · Gate {config.charts.TROPICAL_FUXI.personalitySunGate}
              </div>
            </div>
            <div className="border border-slate-200 rounded p-2 bg-slate-50/60">
              <div className="text-[11px] text-slate-500">Layer Active / Hanging</div>
              <div className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                {layer.definedChannels.length} Ch · {layer.activeGates.length} Gates · {layer.hangingGates.length} Hang
              </div>
            </div>
          </div>

          <div className="text-xs font-medium text-slate-700 flex items-center justify-between">
            <span>Planetary Substructure ({layer.symbolicSystem})</span>
            <span className="font-mono text-[11px] text-slate-500">Gate.Line · C/T/B · N(g)</span>
          </div>

          <div className="overflow-auto max-h-[340px] border border-slate-200 rounded">
            <table className="w-full text-left border-collapse text-[11px] font-mono tabular-nums">
              <thead className="bg-slate-50 sticky top-0 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="py-1.5 px-2 font-medium">Planet</th>
                  <th className="py-1.5 px-2 font-medium">P (Black)</th>
                  <th className="py-1.5 px-2 font-medium">D (Red)</th>
                  <th className="py-1.5 px-2 font-medium">Nuc / Kin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {['Sun', 'Earth', 'Moon', 'NorthNode', 'SouthNode', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto'].map(
                  (planet) => {
                    const pAct = layer.activations.find(
                      (a) => a.aspect === 'PERSONALITY' && a.planet === planet
                    );
                    const dAct = layer.activations.find(
                      (a) => a.aspect === 'DESIGN' && a.planet === planet
                    );
                    if (!pAct || !dAct) return null;
                    const isNucHot =
                      topNuclearSet.has(pAct.address.nuclearGate) ||
                      topNuclearSet.has(dAct.address.nuclearGate);

                    return (
                      <tr key={planet} className="hover:bg-slate-50">
                        <td className="py-1 px-2 text-slate-800 font-medium">{planet}</td>
                        <td className="py-1 px-2">
                          <button
                            type="button"
                            onClick={() => onSelectGate(pAct.address.gate)}
                            className={`text-left hover:underline cursor-pointer ${
                              selectedGate === pAct.address.gate
                                ? 'text-blue-700 font-bold'
                                : 'text-slate-900'
                            }`}
                          >
                            {pAct.address.gate}.{pAct.address.line}{' '}
                            <span className="text-slate-400">
                              C{pAct.address.color}T{pAct.address.tone}B{pAct.address.base}
                            </span>
                          </button>
                        </td>
                        <td className="py-1 px-2">
                          <button
                            type="button"
                            onClick={() => onSelectGate(dAct.address.gate)}
                            className={`text-left hover:underline cursor-pointer ${
                              selectedGate === dAct.address.gate
                                ? 'text-blue-700 font-bold'
                                : 'text-red-700'
                            }`}
                          >
                            {dAct.address.gate}.{dAct.address.line}{' '}
                            <span className="text-slate-400">
                              C{dAct.address.color}T{dAct.address.tone}B{dAct.address.base}
                            </span>
                          </button>
                        </td>
                        <td className="py-1 px-2 text-slate-600">
                          <span className={isNucHot ? 'text-teal-700 font-semibold' : ''}>
                            N({pAct.address.nuclearGate})
                          </span>
                          {chartView === 'DRACONIC_TRUE_TZOLKIN'
                            ? ` · K${pAct.tzolkIn.kin}`
                            : chartView === 'SIDEREAL_FAGAN_MAWANGDUI'
                            ? ` · M${pAct.mawangduiIndex}`
                            : chartView === 'DRACONIC_MEAN_KINGWEN'
                            ? ` · KW${pAct.kingWenPair}`
                            : ` · FX${pAct.fuXiIndex}`}
                        </td>
                      </tr>
                    );
                  }
                )}
              </tbody>
            </table>
          </div>

          {selectedGate && HEXAGRAMS[selectedGate] && (
            <div className="border border-slate-200 rounded p-2.5 bg-slate-50 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-900">
                  Gate {selectedGate}: {HEXAGRAMS[selectedGate].name}
                </span>
                <span className="font-mono text-[11px] text-teal-800">
                  N({selectedGate}) -&gt; Gate {HEXAGRAMS[selectedGate].nuclearGate} (Attractor {HEXAGRAMS[selectedGate].nuclearAttractor})
                </span>
              </div>
              <div className="text-slate-600 mt-1 font-mono text-[11px]">
                {HEXAGRAMS[selectedGate].center} · Binary {HEXAGRAMS[selectedGate].binary} · Fu Xi #{HEXAGRAMS[selectedGate].fuXiIndex} · Mawangdui #{HEXAGRAMS[selectedGate].mawangduiIndex} ({HEXAGRAMS[selectedGate].mawangduiOctet})
              </div>
              <div className="text-slate-500 mt-1 text-[11px]">
                {HEXAGRAMS[selectedGate].keynote} — {HEXAGRAMS[selectedGate].keywords.join(', ')}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
