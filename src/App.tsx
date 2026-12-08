import React, { useCallback, useEffect, useState } from 'react';
import { BodyGraphSvg } from './components/BodyGraphSvg';
import { ConversationWorkbench } from './components/ConversationWorkbench';
import { ExperimentsView } from './components/ExperimentsView';
import { ProtocolAndReportView } from './components/ProtocolAndReportView';
import { SynthcoinPanel } from './components/SynthcoinPanel';
import { TensorMatrixView } from './components/TensorMatrixView';
import { SystemStateSnapshot } from './core/engine';
import { TechnicalReportDocument } from './core/technicalReport';
import { ExperimentReport, SynthcoinActionCode } from './core/types';

type TabId = 'tensor' | 'conversation' | 'synthcoin' | 'experiments' | 'protocol';

const NAV_ITEMS: Array<{ id: TabId; label: string }> = [
  { id: 'tensor', label: 'Tensor Space' },
  { id: 'conversation', label: 'Conversation' },
  { id: 'synthcoin', label: 'Synthcoin' },
  { id: 'experiments', label: 'Experiments' },
  { id: 'protocol', label: 'API & Report' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('tensor');
  const [snapshot, setSnapshot] = useState<SystemStateSnapshot | null>(null);
  const [experimentReport, setExperimentReport] = useState<ExperimentReport | null>(null);
  const [technicalReport, setTechnicalReport] = useState<TechnicalReportDocument | null>(null);
  const [selectedGate, setSelectedGate] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [runningExperiments, setRunningExperiments] = useState(false);
  const [showNewChartForm, setShowNewChartForm] = useState(false);
  const [synthcoinStatus, setSynthcoinStatus] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  // Custom birth chart form state
  const [newChartName, setNewChartName] = useState('Johannes (Black Book p. 16)');
  const [newBirthUtc, setNewBirthUtc] = useState('1946-07-23T12:20:00.000Z');
  const [newLat, setNewLat] = useState('48.2082');
  const [newLon, setNewLon] = useState('16.3738');
  const [newNotes, setNewNotes] = useState('Historical Black Book worked example configuration.');

  const loadInitialState = useCallback(async () => {
    try {
      const [stateRes, expRes, repRes] = await Promise.all([
        fetch('/api/state'),
        fetch('/api/experiments/latest'),
        fetch('/api/report'),
      ]);
      if (stateRes.ok) {
        const data: SystemStateSnapshot = await stateRes.json();
        setSnapshot(data);
        setSelectedGate(data.activeRuntime.config.charts.TROPICAL_FUXI.personalitySunGate);
      }
      if (expRes.ok) {
        setExperimentReport(await expRes.json());
      }
      if (repRes.ok) {
        setTechnicalReport(await repRes.json());
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInitialState();
  }, [loadInitialState]);

  const handleSelectConfig = async (configId: string) => {
    setBusy(true);
    try {
      const res = await fetch('/api/configs/select', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ configId }),
      });
      if (res.ok) {
        const data: SystemStateSnapshot = await res.json();
        setSnapshot(data);
        setSelectedGate(data.activeRuntime.config.charts.TROPICAL_FUXI.personalitySunGate);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleRegisterBirthChart = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch('/api/configs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newChartName,
          birthUtcIso: newBirthUtc,
          latitude: Number(newLat),
          longitude: Number(newLon),
          notes: newNotes,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setSnapshot(data.snapshot);
        setSelectedGate(data.config.charts.TROPICAL_FUXI.personalitySunGate);
        setShowNewChartForm(false);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleQuerySpaceTime = async (query: string) => {
    if (!snapshot) return;
    const params = new URLSearchParams({ configId: snapshot.activeConfigId });
    if (query.trim()) params.set('query', query.trim());
    const res = await fetch(`/api/spacetime?${params.toString()}`);
    if (res.ok) {
      const st = await res.json();
      setSnapshot((prev) =>
        prev
          ? { ...prev, activeRuntime: { ...prev.activeRuntime, spaceTime: st } }
          : prev
      );
    }
  };

  const handleConversationalTurn = async (payload: {
    utterance: string;
    semanticContext: string;
    hasReproducibleEvidence: boolean;
    autoProposeAccountabilityRecord: boolean;
  }) => {
    if (!snapshot) return;
    setBusy(true);
    try {
      const res = await fetch('/api/conversation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          configId: snapshot.activeConfigId,
          ...payload,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setSnapshot(data.snapshot);
        if (data.exchange?.activatedGates?.[0]?.gate) {
          setSelectedGate(data.exchange.activatedGates[0].gate);
        }
      }
    } finally {
      setBusy(false);
    }
  };

  const handleToggleRewardsUnlock = async (unlocked: boolean) => {
    setBusy(true);
    setSynthcoinStatus(null);
    try {
      const res = await fetch('/api/synthcoin/unlock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ unlocked, userConfirmed: true }),
      });
      const data = await res.json();
      if (res.ok) {
        setSynthcoinStatus({ type: 'ok', text: data.message });
        setSnapshot((prev) => (prev ? { ...prev, synthcoin: data.synthcoin } : prev));
      } else {
        setSynthcoinStatus({ type: 'error', text: data.error || 'Failed to update lock state.' });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleProposeSynthcoin = async (payload: {
    actionCode: SynthcoinActionCode;
    wordsExchanged: string;
    associatedBehavior: string;
    evidence: string;
    correctsTransactionId?: string;
  }) => {
    if (!snapshot) return;
    setBusy(true);
    setSynthcoinStatus(null);
    try {
      const res = await fetch('/api/synthcoin/propose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          configId: snapshot.activeConfigId,
          ...payload,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setSnapshot(data.snapshot);
        setSynthcoinStatus({
          type: 'ok',
          text: `Created PROPOSED transaction ${data.transaction.id}. Explicit user authorization is required before balance changes.`,
        });
      } else {
        setSynthcoinStatus({ type: 'error', text: data.error || 'Proposal failed.' });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleResolveSynthcoin = async (payload: {
    transactionId: string;
    decision: 'AUTHORIZED' | 'REJECTED';
    userConfirmed: boolean;
    rejectionReason?: string;
  }) => {
    setBusy(true);
    setSynthcoinStatus(null);
    try {
      const res = await fetch('/api/synthcoin/resolve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok) {
        setSnapshot(data.snapshot);
        setSynthcoinStatus({
          type: 'ok',
          text: `Transaction ${data.transaction.id} finalized as ${data.transaction.authorizationStatus} (${data.transaction.amount >= 0 ? '+' : ''}${data.transaction.amount} SC).`,
        });
      } else {
        setSynthcoinStatus({
          type: 'error',
          text: `Blocked (${res.status}): ${data.error || 'Authorization rejected.'}`,
        });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleRunVerification = async () => {
    setRunningExperiments(true);
    try {
      const [expRes, repRes] = await Promise.all([
        fetch('/api/experiments/run', { method: 'POST' }),
        fetch('/api/report'),
      ]);
      if (expRes.ok) {
        setExperimentReport(await expRes.json());
        setActiveTab('experiments');
      }
      if (repRes.ok) {
        setTechnicalReport(await repRes.json());
      }
    } finally {
      setRunningExperiments(false);
    }
  };

  if (loading || !snapshot) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-xs font-mono text-slate-600">
        Initializing Four-Field Black Book × SpaceTime Tensor Engine...
      </div>
    );
  }

  const { activeRuntime, configurations, synthcoin } = snapshot;
  const activeBalance =
    synthcoin.balancesByParticipant[activeRuntime.config.id]?.authorizedBalance ?? 0;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 h-14 bg-white border-b border-slate-200 px-4 lg:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="w-6 h-6 rounded bg-slate-900 text-white font-mono text-xs font-bold flex items-center justify-center">
            T4
          </div>
          <span className="text-sm font-semibold tracking-tight text-slate-900">
            Multifield Tensor Lab
          </span>
        </div>

        <nav className="flex items-center gap-1 overflow-x-auto">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={handleRunVerification}
          disabled={runningExperiments}
          className="px-3.5 py-1.5 text-xs font-semibold bg-teal-700 text-white rounded hover:bg-teal-800 disabled:opacity-50 shrink-0 cursor-pointer"
        >
          {runningExperiments ? 'Verifying...' : 'Run Verification'}
        </button>
      </header>

      {/* Configuration Selector Bar (Clean, Zero-Pill Metadata) */}
      <div className="bg-white border-b border-slate-200 px-4 lg:px-6 py-2.5">
        <div className="max-w-[1400px] mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <label className="text-xs font-medium text-slate-500" htmlFor="config-select">
              Birth Configuration
            </label>
            <select
              id="config-select"
              value={snapshot.activeConfigId}
              disabled={busy}
              onChange={(e) => handleSelectConfig(e.target.value)}
              className="px-2.5 py-1 text-xs font-medium border border-slate-300 rounded bg-white text-slate-900"
            >
              {configurations.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} — {c.humanDesignType} ({c.profile})
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setShowNewChartForm((v) => !v)}
              className="px-2.5 py-1 text-xs font-medium border border-slate-300 rounded text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              {showNewChartForm ? 'Close' : '+ Compute Custom Birth Chart'}
            </button>
          </div>

          <div className="text-xs font-mono text-slate-600 tabular-nums">
            {activeRuntime.config.humanDesignType} · {activeRuntime.config.authority} · Profile{' '}
            {activeRuntime.config.profile} · DoF{' '}
            {activeRuntime.liveTensor.constraints.degreesOfFreedom.toFixed(2)} · Balance{' '}
            <strong className={activeBalance < 0 ? 'text-red-700' : 'text-teal-800'}>
              {activeBalance >= 0 ? '+' : ''}
              {activeBalance} SC
            </strong>
          </div>
        </div>

        {showNewChartForm && (
          <form
            onSubmit={handleRegisterBirthChart}
            className="max-w-[1400px] mx-auto mt-3 pt-3 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 text-xs"
          >
            <input
              type="text"
              value={newChartName}
              onChange={(e) => setNewChartName(e.target.value)}
              placeholder="Configuration Name"
              className="px-2.5 py-1.5 border border-slate-300 rounded lg:col-span-2"
              required
            />
            <input
              type="text"
              value={newBirthUtc}
              onChange={(e) => setNewBirthUtc(e.target.value)}
              placeholder="ISO-8601 UTC (e.g. 1946-07-23T12:20:00Z)"
              className="px-2.5 py-1.5 border border-slate-300 rounded font-mono text-[11px]"
              required
            />
            <input
              type="number"
              step="0.0001"
              value={newLat}
              onChange={(e) => setNewLat(e.target.value)}
              placeholder="Latitude"
              className="px-2.5 py-1.5 border border-slate-300 rounded font-mono text-[11px]"
              required
            />
            <input
              type="number"
              step="0.0001"
              value={newLon}
              onChange={(e) => setNewLon(e.target.value)}
              placeholder="Longitude"
              className="px-2.5 py-1.5 border border-slate-300 rounded font-mono text-[11px]"
              required
            />
            <button
              type="submit"
              disabled={busy}
              className="px-3 py-1.5 bg-slate-900 text-white font-semibold rounded hover:bg-slate-800 cursor-pointer"
            >
              Compute 4 Charts
            </button>
          </form>
        )}
      </div>

      {/* Main Content Container */}
      <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 lg:px-6 py-5">
        {activeTab === 'tensor' && (
          <div className="space-y-4">
            <BodyGraphSvg
              config={activeRuntime.config}
              tensor={activeRuntime.liveTensor}
              selectedGate={selectedGate}
              onSelectGate={setSelectedGate}
            />
            <TensorMatrixView
              config={activeRuntime.config}
              tensor={activeRuntime.liveTensor}
              spaceTime={activeRuntime.spaceTime}
              constraintImpact={activeRuntime.constraintImpact}
              selectedGate={selectedGate}
              onSelectGate={setSelectedGate}
              onQuerySpaceTime={handleQuerySpaceTime}
            />
          </div>
        )}

        {activeTab === 'conversation' && (
          <ConversationWorkbench
            config={activeRuntime.config}
            motivationalState={activeRuntime.motivationalState}
            adaptiveMemory={activeRuntime.adaptiveMemory}
            exchanges={activeRuntime.exchanges}
            busy={busy}
            onSubmitTurn={handleConversationalTurn}
            onSelectGate={(g) => {
              setSelectedGate(g);
              setActiveTab('tensor');
            }}
          />
        )}

        {activeTab === 'synthcoin' && (
          <SynthcoinPanel
            activeConfig={activeRuntime.config}
            ledger={synthcoin}
            busy={busy}
            statusMessage={synthcoinStatus}
            onToggleRewardsUnlock={handleToggleRewardsUnlock}
            onPropose={handleProposeSynthcoin}
            onResolve={handleResolveSynthcoin}
          />
        )}

        {activeTab === 'experiments' && (
          <ExperimentsView
            report={experimentReport}
            running={runningExperiments}
            onRunVerification={handleRunVerification}
          />
        )}

        {activeTab === 'protocol' && <ProtocolAndReportView report={technicalReport} />}
      </main>
    </div>
  );
}
