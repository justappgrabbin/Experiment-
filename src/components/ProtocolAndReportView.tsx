import React, { useEffect, useState } from 'react';
import { TechnicalReportDocument } from '../core/technicalReport';

interface ProtocolAndReportViewProps {
  report: TechnicalReportDocument | null;
}

const MCP_PRESETS = [
  {
    label: 'initialize',
    payload: {
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: { protocolVersion: '2025-03-26', clientInfo: { name: 'workbench-tester', version: '1.0' } },
    },
  },
  {
    label: 'tools/list',
    payload: { jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} },
  },
  {
    label: 'resources/list',
    payload: { jsonrpc: '2.0', id: 3, method: 'resources/list', params: {} },
  },
  {
    label: 'tools/call: inspect_four_field_tensor',
    payload: {
      jsonrpc: '2.0',
      id: 4,
      method: 'tools/call',
      params: { name: 'inspect_four_field_tensor', arguments: {} },
    },
  },
  {
    label: 'tools/call: run_verification_experiments',
    payload: {
      jsonrpc: '2.0',
      id: 5,
      method: 'tools/call',
      params: { name: 'run_verification_experiments', arguments: {} },
    },
  },
];

export const ProtocolAndReportView: React.FC<ProtocolAndReportViewProps> = ({ report }) => {
  const [pluginManifest, setPluginManifest] = useState<string>('Loading /.well-known/ai-plugin.json...');
  const [mcpDiscovery, setMcpDiscovery] = useState<string>('Loading /mcp discovery...');
  const [mcpRequestText, setMcpRequestText] = useState<string>(
    JSON.stringify(MCP_PRESETS[1].payload, null, 2)
  );
  const [mcpResponseText, setMcpResponseText] = useState<string>('');
  const [mcpBusy, setMcpBusy] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch('/.well-known/ai-plugin.json').then((r) => r.json()),
      fetch('/mcp').then((r) => r.json()),
    ])
      .then(([manifest, mcp]) => {
        setPluginManifest(JSON.stringify(manifest, null, 2));
        setMcpDiscovery(JSON.stringify(mcp, null, 2));
      })
      .catch(() => {
        setPluginManifest('Unable to fetch manifest.');
        setMcpDiscovery('Unable to fetch MCP metadata.');
      });
  }, []);

  const executeMcpRpc = async () => {
    setMcpBusy(true);
    try {
      const parsed = JSON.parse(mcpRequestText);
      const res = await fetch('/mcp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed),
      });
      const json = await res.json();
      setMcpResponseText(JSON.stringify(json, null, 2));
    } catch (err) {
      setMcpResponseText(err instanceof Error ? `Error: ${err.message}` : 'Invalid JSON-RPC request.');
    } finally {
      setMcpBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Live GPT Plugin & MCP Server Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-md p-4 space-y-3">
          <div className="pb-2 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                GPT Plugin &amp; OpenAPI 3.1 Endpoints
              </h2>
              <p className="text-xs text-slate-500 font-mono mt-0.5">
                GET /.well-known/ai-plugin.json · GET /openapi.json
              </p>
            </div>
            <a
              href="/openapi.json"
              target="_blank"
              rel="noreferrer"
              className="text-xs font-mono text-blue-700 hover:underline"
            >
              Open /openapi.json
            </a>
          </div>
          <pre className="p-3 bg-slate-950 text-slate-100 rounded text-[11px] font-mono overflow-auto max-h-56">
            {pluginManifest}
          </pre>

          <div className="pt-2 border-t border-slate-200">
            <h3 className="text-xs font-semibold text-slate-800 mb-1.5">
              MCP Server Discovery (GET /mcp)
            </h3>
            <pre className="p-3 bg-slate-950 text-slate-100 rounded text-[11px] font-mono overflow-auto max-h-44">
              {mcpDiscovery}
            </pre>
          </div>
        </div>

        {/* Interactive MCP JSON-RPC 2.0 Console */}
        <div className="bg-white border border-slate-200 rounded-md p-4 space-y-3">
          <div className="pb-2 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">
              Live MCP JSON-RPC 2.0 Console (POST /mcp)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Invoke any of the 12 MCP tools, 4 resources, or 2 prompts directly against the live engine.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {MCP_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setMcpRequestText(JSON.stringify(p.payload, null, 2))}
                className="px-2 py-1 text-[11px] font-mono border border-slate-200 rounded bg-slate-50 text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                {p.label}
              </button>
            ))}
          </div>

          <textarea
            rows={6}
            value={mcpRequestText}
            onChange={(e) => setMcpRequestText(e.target.value)}
            className="w-full p-2.5 text-[11px] font-mono border border-slate-300 rounded bg-white text-slate-900"
          />

          <div className="flex justify-end">
            <button
              type="button"
              onClick={executeMcpRpc}
              disabled={mcpBusy}
              className="px-3.5 py-1.5 text-xs font-semibold bg-slate-900 text-white rounded hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
            >
              {mcpBusy ? 'Sending RPC...' : 'Send POST /mcp'}
            </button>
          </div>

          {mcpResponseText && (
            <pre className="p-3 bg-slate-950 text-teal-200 rounded text-[11px] font-mono overflow-auto max-h-56">
              {mcpResponseText}
            </pre>
          )}
        </div>
      </div>

      {/* Technical Report & Mathematical Representation */}
      {report && (
        <div className="bg-white border border-slate-200 rounded-md p-5 space-y-5">
          <div className="pb-3 border-b border-slate-200">
            <h2 className="text-base font-semibold text-slate-900">{report.title}</h2>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed bg-slate-50 border border-slate-200 rounded p-2.5">
              <strong className="text-slate-900">Epistemic Boundary:</strong>{' '}
              {report.epistemicBoundaryStatement}
            </p>
          </div>

          {/* Mathematical Mapping Table */}
          <div>
            <h3 className="text-sm font-semibold text-slate-900 mb-2">
              Black Book Mechanics × SpaceTime Semantics Tensor Derivation
            </h3>
            <div className="overflow-x-auto border border-slate-200 rounded">
              <table className="w-full text-xs border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 text-[11px]">
                  <tr>
                    <th className="py-2 px-2.5 text-left font-medium">Black Book Structure</th>
                    <th className="py-2 px-2.5 text-left font-medium">SpaceTime Role</th>
                    <th className="py-2 px-2.5 text-left font-medium">Tensor Operator</th>
                    <th className="py-2 px-2.5 text-left font-medium">Computational Constraint</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-[11px]">
                  {report.mathematicalMappingTable.map((row) => (
                    <tr key={row.blackBookStructure} className="align-top">
                      <td className="py-2 px-2.5 font-semibold text-slate-900">{row.blackBookStructure}</td>
                      <td className="py-2 px-2.5 font-mono text-teal-800">{row.spaceTimeRole}</td>
                      <td className="py-2 px-2.5 font-mono text-slate-700">{row.tensorOperator}</td>
                      <td className="py-2 px-2.5 text-slate-600">{row.computationalConstraint}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Report Sections */}
          <div className="space-y-4">
            {report.sections.map((sec) => (
              <div key={sec.id} className="border-t border-slate-200 pt-4 space-y-2">
                <h3 className="text-sm font-semibold text-slate-900">{sec.title}</h3>
                <p className="text-xs text-slate-700 leading-relaxed">{sec.summary}</p>
                {sec.equations && (
                  <pre className="p-3 bg-slate-50 border border-slate-200 rounded text-[11px] font-mono text-slate-800 overflow-x-auto leading-relaxed">
                    {sec.equations.join('\n')}
                  </pre>
                )}
                <ul className="list-disc pl-5 space-y-1 text-xs text-slate-600 leading-relaxed">
                  {sec.bullets.map((b, idx) => (
                    <li key={idx}>{b}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {/* Reference Repository Audit */}
          <div className="border-t border-slate-200 pt-4 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">
              Reference Repository Audit (Reused Mechanics vs. Identified Gaps)
            </h3>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {report.referenceRepositoryAudit.map((repo) => (
                <div key={repo.repository} className="border border-slate-200 rounded p-3 text-xs space-y-2">
                  <div>
                    <div className="font-mono font-semibold text-slate-900">{repo.repository}</div>
                    <div className="text-[11px] text-slate-500">{repo.role}</div>
                  </div>
                  <div>
                    <div className="font-medium text-teal-800 text-[11px] mb-1">Reused Mechanics</div>
                    <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-slate-600">
                      {repo.reusedMechanics.map((m, i) => (
                        <li key={i}>{m}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <div className="font-medium text-slate-800 text-[11px] mb-1">Gaps &amp; Extensions Built</div>
                    <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-slate-600">
                      {repo.identifiedGapsAndExtensions.map((g, i) => (
                        <li key={i}>{g}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
