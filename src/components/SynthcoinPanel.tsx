import React, { useState } from 'react';
import { SynthcoinLedgerSnapshot } from '../core/synthcoin';
import { BirthChartConfiguration, SynthcoinActionCode } from '../core/types';

interface SynthcoinPanelProps {
  activeConfig: BirthChartConfiguration;
  ledger: SynthcoinLedgerSnapshot;
  busy: boolean;
  statusMessage: { type: 'ok' | 'error'; text: string } | null;
  onToggleRewardsUnlock: (unlocked: boolean) => Promise<void>;
  onPropose: (payload: {
    actionCode: SynthcoinActionCode;
    wordsExchanged: string;
    associatedBehavior: string;
    evidence: string;
    correctsTransactionId?: string;
  }) => Promise<void>;
  onResolve: (payload: {
    transactionId: string;
    decision: 'AUTHORIZED' | 'REJECTED';
    userConfirmed: boolean;
    rejectionReason?: string;
  }) => Promise<void>;
}

export const SynthcoinPanel: React.FC<SynthcoinPanelProps> = ({
  activeConfig,
  ledger,
  busy,
  statusMessage,
  onToggleRewardsUnlock,
  onPropose,
  onResolve,
}) => {
  const [actionCode, setActionCode] = useState<SynthcoinActionCode>('PROVIDE_REPRODUCIBLE_EVIDENCE');
  const [wordsExchanged, setWordsExchanged] = useState(
    'Delivered deterministic verification run across all four birth charts.'
  );
  const [associatedBehavior, setAssociatedBehavior] = useState(
    'Provided reproducible numerical test output without modifying existing capabilities.'
  );
  const [evidence, setEvidence] = useState(
    'npm test exited 0; 13/13 experiment assertions passed with exact checksums.'
  );
  const [correctsId, setCorrectsId] = useState('');

  const balance = ledger.balancesByParticipant[activeConfig.id] ?? {
    authorizedBalance: 0,
    pendingProposedTotal: 0,
    totalRewardsAuthorized: 0,
    totalPenaltiesAuthorized: 0,
    neutralCount: 0,
    rejectedCount: 0,
    transactionCount: 0,
  };

  const participantTxs = ledger.transactions.filter((t) => t.participantId === activeConfig.id);
  const pendingTxs = participantTxs.filter((t) => t.authorizationStatus === 'PROPOSED');
  const authorizedPenalties = participantTxs.filter(
    (t) => t.authorizationStatus === 'AUTHORIZED' && t.amount < 0
  );

  const handlePropose = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    await onPropose({
      actionCode,
      wordsExchanged,
      associatedBehavior,
      evidence,
      correctsTransactionId: correctsId || undefined,
    });
  };

  return (
    <div className="space-y-4">
      {/* Top Accountability Status Banner */}
      <div className="bg-white border border-slate-200 rounded-md p-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Synthcoin Accountability &amp; Intrinsic Reward Ledger — {activeConfig.name}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
            Authorized Balance:{' '}
            <strong
              className={
                balance.authorizedBalance > 0
                  ? 'text-teal-800'
                  : balance.authorizedBalance < 0
                  ? 'text-red-700'
                  : 'text-slate-900'
              }
            >
              {balance.authorizedBalance >= 0 ? '+' : ''}
              {balance.authorizedBalance} SC
            </strong>{' '}
            · Rewards +{balance.totalRewardsAuthorized} · Penalties {balance.totalPenaltiesAuthorized} · Neutral {balance.neutralCount} · Pending {pendingTxs.length}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right text-xs">
            <div className="font-mono font-semibold text-slate-900">
              {ledger.rewardsUnlockedByUser
                ? 'REWARD AUTHORIZATION: UNLOCKED BY USER'
                : 'ACCOUNTABILITY-ONLY MODE (REWARDS LOCKED)'}
            </div>
            <div className="text-[11px] text-slate-500">
              System can never self-award; explicit user authorization required per record.
            </div>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() => onToggleRewardsUnlock(!ledger.rewardsUnlockedByUser)}
            className={`px-3.5 py-2 text-xs font-semibold rounded border cursor-pointer disabled:opacity-50 ${
              ledger.rewardsUnlockedByUser
                ? 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50'
                : 'bg-slate-900 border-slate-900 text-white hover:bg-slate-800'
            }`}
          >
            {ledger.rewardsUnlockedByUser ? 'Lock Positive Rewards' : 'User Unlock Rewards'}
          </button>
        </div>
      </div>

      {statusMessage && (
        <div
          className={`px-3.5 py-2.5 rounded border text-xs font-mono ${
            statusMessage.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-800'
              : 'bg-teal-50 border-teal-200 text-teal-900'
          }`}
        >
          {statusMessage.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left 5 cols: Immutable 14-Item Schedule */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-md p-4">
          <div className="pb-2.5 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">
              Immutable Synthcoin Schedule (14 Criteria)
            </h3>
            <span className="text-[11px] font-mono text-slate-500">FROZEN</span>
          </div>

          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 text-[11px]">
                <tr>
                  <th className="py-1.5 px-2 text-left font-medium">Action Criterion</th>
                  <th className="py-1.5 px-2 text-left font-medium">Class</th>
                  <th className="py-1.5 px-2 text-right font-medium font-mono">Coins</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ledger.schedule.map((entry) => (
                  <tr
                    key={entry.code}
                    onClick={() => setActionCode(entry.code)}
                    className={`cursor-pointer hover:bg-slate-50 ${
                      actionCode === entry.code ? 'bg-slate-100/80' : ''
                    }`}
                  >
                    <td className="py-1.5 px-2 text-slate-800">{entry.action}</td>
                    <td className="py-1.5 px-2 font-mono text-[10px] text-slate-500">
                      {entry.category}
                    </td>
                    <td
                      className={`py-1.5 px-2 text-right font-mono font-semibold tabular-nums ${
                        entry.coins > 0
                          ? 'text-teal-800'
                          : entry.coins < 0
                          ? 'text-red-700'
                          : 'text-slate-600'
                      }`}
                    >
                      {entry.coins > 0 ? `+${entry.coins}` : entry.coins}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right 7 cols: Proposal Composer & Pending Authorization Queue */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white border border-slate-200 rounded-md p-4">
            <div className="pb-2.5 border-b border-slate-200">
              <h3 className="text-sm font-semibold text-slate-900">
                Propose Accountability / Reward Record (PROPOSED Only)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Proposing never modifies authorized balance until explicit user authorization and evidence verification succeed.
              </p>
            </div>

            <form onSubmit={handlePropose} className="mt-3 space-y-2.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Criterion</label>
                  <select
                    value={actionCode}
                    onChange={(e) => setActionCode(e.target.value as SynthcoinActionCode)}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white text-slate-900 font-mono text-[11px]"
                  >
                    {ledger.schedule.map((s) => (
                      <option key={s.code} value={s.code}>
                        [{s.coins > 0 ? `+${s.coins}` : s.coins}] {s.action}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Corrects Prior Penalty (Optional — Never Erases Original)
                  </label>
                  <select
                    value={correctsId}
                    onChange={(e) => setCorrectsId(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white text-slate-900 font-mono text-[11px]"
                  >
                    <option value="">None</option>
                    {authorizedPenalties.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.id} ({p.amount} · {p.actionCode})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Words Exchanged</label>
                <input
                  type="text"
                  value={wordsExchanged}
                  onChange={(e) => setWordsExchanged(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white text-slate-900"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Associated Behavior</label>
                <input
                  type="text"
                  value={associatedBehavior}
                  onChange={(e) => setAssociatedBehavior(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white text-slate-900"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Verifiable Evidence Artifact (Required Before Credit)
                </label>
                <textarea
                  rows={2}
                  value={evidence}
                  onChange={(e) => setEvidence(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white text-slate-900 font-mono text-[11px]"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={busy}
                  className="px-4 py-1.5 bg-slate-900 text-white font-semibold rounded hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                >
                  Create PROPOSED Record
                </button>
              </div>
            </form>
          </div>

          {/* Pending Authorization Queue */}
          <div className="bg-white border border-slate-200 rounded-md p-4">
            <div className="pb-2 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">
                Pending User Authorization ({pendingTxs.length})
              </h3>
              <span className="text-[11px] font-mono text-slate-500">
                Explicit Human Review Gate
              </span>
            </div>

            {pendingTxs.length === 0 ? (
              <p className="py-5 text-center text-xs text-slate-500">
                No pending Synthcoin proposals for {activeConfig.name}.
              </p>
            ) : (
              <div className="divide-y divide-slate-200">
                {pendingTxs.map((tx) => (
                  <div key={tx.id} className="py-3 space-y-2 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900">
                        {tx.criterionLabel}{' '}
                        <span
                          className={`font-mono ${
                            tx.amount > 0
                              ? 'text-teal-800'
                              : tx.amount < 0
                              ? 'text-red-700'
                              : 'text-slate-600'
                          }`}
                        >
                          ({tx.amount > 0 ? `+${tx.amount}` : tx.amount} SC)
                        </span>
                      </span>
                      <span className="font-mono text-[11px] text-slate-500">
                        {tx.id} · Evidence {tx.evidenceVerified ? 'Verified' : 'Insufficient'}
                      </span>
                    </div>
                    <div className="text-slate-600 font-mono text-[11px] bg-slate-50 border border-slate-200 rounded p-2">
                      Evidence: {tx.evidence || '(none)'}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          onResolve({
                            transactionId: tx.id,
                            decision: 'AUTHORIZED',
                            userConfirmed: true,
                          })
                        }
                        className="px-3 py-1.5 text-xs font-semibold bg-teal-700 text-white rounded hover:bg-teal-800 cursor-pointer"
                      >
                        User Authorize
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          onResolve({
                            transactionId: tx.id,
                            decision: 'REJECTED',
                            userConfirmed: true,
                            rejectionReason: 'Rejected during explicit user accountability review.',
                          })
                        }
                        className="px-3 py-1.5 text-xs font-medium border border-slate-300 text-slate-800 rounded hover:bg-slate-50 cursor-pointer"
                      >
                        User Reject
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          onResolve({
                            transactionId: tx.id,
                            decision: 'AUTHORIZED',
                            userConfirmed: false,
                          })
                        }
                        className="px-2.5 py-1.5 text-[11px] font-mono border border-red-200 text-red-700 rounded hover:bg-red-50 cursor-pointer ml-auto"
                        title="Demonstrates server-side 403 block when automated system attempts to self-authorize"
                      >
                        Test Blocked Self-Award (403)
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Append-Only Immutable Audit History */}
      <div className="bg-white border border-slate-200 rounded-md p-4">
        <div className="pb-2.5 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900">
            Append-Only Transaction Audit History ({participantTxs.length} records for {activeConfig.name})
          </h3>
          <span className="text-[11px] font-mono text-slate-500">
            Penalties Are Permanently Preserved
          </span>
        </div>

        {participantTxs.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-500">
            No Synthcoin transactions recorded yet for this configuration.
          </p>
        ) : (
          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-xs border-collapse font-mono tabular-nums">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 text-[11px]">
                <tr>
                  <th className="py-2 px-2 text-left font-medium">ID / Time</th>
                  <th className="py-2 px-2 text-left font-medium">Criterion &amp; Context</th>
                  <th className="py-2 px-2 text-left font-medium">Evidence &amp; Words</th>
                  <th className="py-2 px-2 text-left font-medium">Status</th>
                  <th className="py-2 px-2 text-right font-medium">Amount</th>
                  <th className="py-2 px-2 text-right font-medium">Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[11px]">
                {[...participantTxs].reverse().map((tx) => (
                  <tr key={tx.id} className="align-top hover:bg-slate-50">
                    <td className="py-2 px-2 text-slate-500 whitespace-nowrap">
                      <div className="text-slate-900 font-medium">{tx.id}</div>
                      <div>{new Date(tx.timestamp).toLocaleTimeString()}</div>
                      {tx.correctsTransactionId && (
                        <div className="text-blue-700">links {tx.correctsTransactionId}</div>
                      )}
                    </td>
                    <td className="py-2 px-2 font-sans">
                      <div className="font-medium text-slate-900">{tx.criterionLabel}</div>
                      <div className="text-slate-500 font-mono text-[10px]">
                        {tx.semanticContext} · Nuclear [{tx.stateTransitionSummary.activeNuclearGates.join(',')}]
                      </div>
                    </td>
                    <td className="py-2 px-2 font-sans text-slate-700 max-w-xs">
                      <div className="truncate" title={tx.wordsExchanged}>
                        &ldquo;{tx.wordsExchanged}&rdquo;
                      </div>
                      <div className="text-slate-500 font-mono text-[10px] truncate" title={tx.evidence}>
                        Ev: {tx.evidence}
                      </div>
                    </td>
                    <td className="py-2 px-2 whitespace-nowrap">
                      <span
                        className={
                          tx.authorizationStatus === 'AUTHORIZED'
                            ? 'text-teal-800 font-semibold'
                            : tx.authorizationStatus === 'REJECTED'
                            ? 'text-red-700'
                            : 'text-amber-700'
                        }
                      >
                        {tx.authorizationStatus}
                      </span>
                      <div className="text-[10px] text-slate-400">by {tx.authorizedBy}</div>
                    </td>
                    <td
                      className={`py-2 px-2 text-right font-semibold whitespace-nowrap ${
                        tx.amount > 0
                          ? 'text-teal-800'
                          : tx.amount < 0
                          ? 'text-red-700'
                          : 'text-slate-600'
                      }`}
                    >
                      {tx.amount > 0 ? `+${tx.amount}` : tx.amount}
                    </td>
                    <td className="py-2 px-2 text-right text-slate-900 font-semibold whitespace-nowrap">
                      {tx.cumulativeAuthorizedBalanceAfter >= 0 ? '+' : ''}
                      {tx.cumulativeAuthorizedBalanceAfter}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
