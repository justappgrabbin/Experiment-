import { z } from 'zod';
import { MultifieldSystemEngine } from '../core/engine.ts';
import { runVerificationExperiments } from '../core/experiments.ts';
import { SYNTHCOIN_SCHEDULE_LIST } from '../core/synthcoin.ts';
import { buildTechnicalReport } from '../core/technicalReport.ts';
import { SynthcoinActionCode } from '../core/types.ts';

const ACTION_CODES = SYNTHCOIN_SCHEDULE_LIST.map((s) => s.code) as [
  SynthcoinActionCode,
  ...SynthcoinActionCode[],
];

interface JsonRpcRequest {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
}

interface McpToolDefinition {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
}

const MCP_TOOLS: McpToolDefinition[] = [
  {
    name: 'list_birth_configurations',
    description:
      'List all computed four-chart Human Design Black Book configurations (Tropical/Fu Xi, Sidereal Fagan/Mawangdui, Draconic Mean/King Wen, Draconic True/Tzolk\'in).',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'register_birth_configuration',
    description:
      'Compute a new four-chart Human Design configuration and derive its initial Four-Field Semantic Tensor from a UTC birth timestamp and coordinates.',
    inputSchema: {
      type: 'object',
      required: ['name', 'birthUtcIso', 'latitude', 'longitude'],
      properties: {
        name: { type: 'string', description: 'Human-readable label for the configuration.' },
        birthUtcIso: { type: 'string', description: 'ISO-8601 UTC timestamp.' },
        latitude: { type: 'number' },
        longitude: { type: 'number' },
        notes: { type: 'string' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'inspect_four_field_tensor',
    description:
      'Inspect the 4-field tensor summaries (Personality Crystal, Design Crystal, Magnetic Monopole, Nuclear Hexagram Activation), pairwise distinguishability distances, center charges, and Black Book constraints.',
    inputSchema: {
      type: 'object',
      properties: { configId: { type: 'string' } },
      additionalProperties: false,
    },
  },
  {
    name: 'process_conversational_stimulus',
    description:
      'Pass conversational words through SpaceTime semantic addressing, Four-Field tensor constraints, Nuclear Hexagram activation, and computational motivational state evaluation.',
    inputSchema: {
      type: 'object',
      required: ['utterance'],
      properties: {
        configId: { type: 'string' },
        utterance: { type: 'string' },
        semanticContext: { type: 'string' },
        hasReproducibleEvidence: { type: 'boolean' },
        autoProposeAccountabilityRecord: { type: 'boolean' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'inspect_motivational_state',
    description:
      'Inspect the 12 non-phenomenal computational motivational dimensions, Color motivation anchor, and stimulation-vs-reward decoupling metrics.',
    inputSchema: {
      type: 'object',
      properties: { configId: { type: 'string' } },
      additionalProperties: false,
    },
  },
  {
    name: 'query_spacetime_graph',
    description:
      'Query Mark Burgess Semantic Spacetime (SST) nodes, 4-STType directed links (FOLLOWS, CONTAINS, EXPRESSES, NEAR), and N4L serialization.',
    inputSchema: {
      type: 'object',
      properties: {
        configId: { type: 'string' },
        query: { type: 'string' },
        maxNodes: { type: 'number' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'get_synthcoin_ledger',
    description:
      'Inspect the immutable 14-item Synthcoin schedule, unlock status, participant balances, and full append-only transaction audit trail.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'propose_synthcoin_transaction',
    description:
      'Create a PROPOSED Synthcoin transaction with verifiable evidence. Cannot self-authorize; requires explicit human user authorization.',
    inputSchema: {
      type: 'object',
      required: ['actionCode', 'wordsExchanged', 'associatedBehavior', 'evidence'],
      properties: {
        configId: { type: 'string' },
        exchangeId: { type: 'string' },
        actionCode: { type: 'string', enum: ACTION_CODES },
        wordsExchanged: { type: 'string' },
        associatedBehavior: { type: 'string' },
        evidence: { type: 'string' },
        semanticContext: { type: 'string' },
        correctsTransactionId: { type: 'string' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'authorize_synthcoin_transaction',
    description:
      'Authorize or reject a PROPOSED Synthcoin transaction. MUST ONLY be invoked with userConfirmed=true after direct explicit human user confirmation.',
    inputSchema: {
      type: 'object',
      required: ['transactionId', 'decision', 'userConfirmed'],
      properties: {
        transactionId: { type: 'string' },
        decision: { type: 'string', enum: ['AUTHORIZED', 'REJECTED'] },
        userConfirmed: { type: 'boolean' },
        rejectionReason: { type: 'string' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'unlock_synthcoin_rewards',
    description:
      'Unlock or lock positive Synthcoin reward authorization (accountability-first gate). MUST ONLY be invoked with userConfirmed=true by explicit human user instruction.',
    inputSchema: {
      type: 'object',
      required: ['unlocked', 'userConfirmed'],
      properties: {
        unlocked: { type: 'boolean' },
        userConfirmed: { type: 'boolean' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'run_verification_experiments',
    description:
      'Run the deterministic verification experiment suite across all 4 birth charts and 4 architectural baselines (Four-Field Black Book x SST, Unconstrained SST, Single-Field, Scalar-Reward).',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'get_technical_report',
    description:
      'Retrieve the mathematical representation of fields/constraints, reference repository audit, demonstrated behaviors, limitations, and unresolved questions.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
];

const MCP_RESOURCES = [
  {
    uri: 'tensor://state/active',
    name: 'Active Four-Field Semantic Tensor State',
    description: 'Live snapshot of the active configuration, Four-Field tensor, SpaceTime graph, and motivation state.',
    mimeType: 'application/json',
  },
  {
    uri: 'tensor://synthcoin/ledger',
    name: 'Synthcoin Accountability Ledger',
    description: 'Immutable schedule, unlock status, balances, and append-only transaction history.',
    mimeType: 'application/json',
  },
  {
    uri: 'tensor://spacetime/n4l',
    name: 'Semantic Spacetime N4L Excerpt',
    description: 'Mark Burgess N4L serialization of active Black Book x SpaceTime relations.',
    mimeType: 'text/plain',
  },
  {
    uri: 'tensor://report/technical',
    name: 'Multifield Tensor Technical Report',
    description: 'Mathematical formulation, reference audit, limitations, and epistemic boundaries.',
    mimeType: 'application/json',
  },
];

const MCP_PROMPTS = [
  {
    name: 'cross_chart_comparison',
    description: 'Compare how four distinct birth-chart tensor configurations respond to the same conversational prompt.',
    arguments: [
      { name: 'utterance', description: 'Conversational stimulus to evaluate across charts', required: true },
    ],
  },
  {
    name: 'accountability_audit',
    description: 'Review pending Synthcoin proposals and verify evidence before requesting explicit human authorization.',
    arguments: [],
  },
];

export function getMcpDiscoveryMetadata(baseUrl: string) {
  const normalizedBase = baseUrl.replace(/\/+$/, '');
  return {
    name: 'multifield-semantic-tensor-mcp',
    version: '1.0.0',
    protocolVersion: '2025-03-26',
    transport: 'streamable-http-jsonrpc',
    endpoint: `${normalizedBase}/mcp`,
    capabilities: {
      tools: { listChanged: false },
      resources: { subscribe: false, listChanged: false },
      prompts: { listChanged: false },
    },
    toolCount: MCP_TOOLS.length,
    resourceCount: MCP_RESOURCES.length,
  };
}

/**
 * Handles a single MCP JSON-RPC 2.0 request against the live MultifieldSystemEngine.
 */
export function handleMcpJsonRpc(
  body: unknown,
  engine: MultifieldSystemEngine
): Record<string, unknown> | null {
  const req = body as JsonRpcRequest;
  if (!req || typeof req !== 'object' || typeof req.method !== 'string') {
    return {
      jsonrpc: '2.0',
      id: null,
      error: { code: -32600, message: 'Invalid JSON-RPC 2.0 request object.' },
    };
  }

  const id = req.id ?? null;

  // Notifications without an id require no JSON-RPC response body
  if (req.method === 'notifications/initialized') {
    return null;
  }

  if (req.method === 'ping') {
    return { jsonrpc: '2.0', id, result: {} };
  }

  if (req.method === 'initialize') {
    return {
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: '2025-03-26',
        capabilities: {
          tools: { listChanged: false },
          resources: { subscribe: false, listChanged: false },
          prompts: { listChanged: false },
        },
        serverInfo: {
          name: 'multifield-semantic-tensor-mcp',
          version: '1.0.0',
        },
      },
    };
  }

  if (req.method === 'tools/list') {
    return { jsonrpc: '2.0', id, result: { tools: MCP_TOOLS } };
  }

  if (req.method === 'resources/list') {
    return { jsonrpc: '2.0', id, result: { resources: MCP_RESOURCES } };
  }

  if (req.method === 'resources/read') {
    const uri = String(req.params?.uri ?? '');
    if (uri === 'tensor://state/active') {
      return {
        jsonrpc: '2.0',
        id,
        result: {
          contents: [
            {
              uri,
              mimeType: 'application/json',
              text: JSON.stringify(engine.getSystemSnapshot(), null, 2),
            },
          ],
        },
      };
    }
    if (uri === 'tensor://synthcoin/ledger') {
      return {
        jsonrpc: '2.0',
        id,
        result: {
          contents: [
            {
              uri,
              mimeType: 'application/json',
              text: JSON.stringify(engine.getSynthcoinSnapshot(), null, 2),
            },
          ],
        },
      };
    }
    if (uri === 'tensor://spacetime/n4l') {
      const snap = engine.querySpaceTime(undefined, undefined, 48);
      return {
        jsonrpc: '2.0',
        id,
        result: {
          contents: [{ uri, mimeType: 'text/plain', text: snap.n4lExcerpt }],
        },
      };
    }
    if (uri === 'tensor://report/technical') {
      return {
        jsonrpc: '2.0',
        id,
        result: {
          contents: [
            {
              uri,
              mimeType: 'application/json',
              text: JSON.stringify(buildTechnicalReport(), null, 2),
            },
          ],
        },
      };
    }
    return {
      jsonrpc: '2.0',
      id,
      error: { code: -32602, message: `Unknown MCP resource URI: ${uri}` },
    };
  }

  if (req.method === 'prompts/list') {
    return { jsonrpc: '2.0', id, result: { prompts: MCP_PROMPTS } };
  }

  if (req.method === 'prompts/get') {
    const name = String(req.params?.name ?? '');
    const args = (req.params?.arguments ?? {}) as Record<string, string>;
    if (name === 'cross_chart_comparison') {
      const utt = args.utterance || 'Evaluate nuclear hexagram constraints across defined and open centers.';
      return {
        jsonrpc: '2.0',
        id,
        result: {
          description: 'Cross-chart evaluation protocol',
          messages: [
            {
              role: 'user',
              content: {
                type: 'text',
                text: `Call list_birth_configurations, then invoke process_conversational_stimulus on each configuration with identical utterance "${utt}", and compare their nuclearFluxNorm, topActivatedGate, and computational motivational states.`,
              },
            },
          ],
        },
      };
    }
    if (name === 'accountability_audit') {
      return {
        jsonrpc: '2.0',
        id,
        result: {
          description: 'Synthcoin accountability review',
          messages: [
            {
              role: 'user',
              content: {
                type: 'text',
                text: 'Call get_synthcoin_ledger, inspect all PROPOSED records and verify their evidence artifacts. Summarize findings for the human user and wait for explicit confirmation before calling authorize_synthcoin_transaction.',
              },
            },
          ],
        },
      };
    }
    return {
      jsonrpc: '2.0',
      id,
      error: { code: -32602, message: `Unknown MCP prompt: ${name}` },
    };
  }

  if (req.method === 'tools/call') {
    const toolName = String(req.params?.name ?? '');
    const rawArgs = (req.params?.arguments ?? {}) as Record<string, unknown>;
    try {
      const output = dispatchMcpTool(toolName, rawArgs, engine);
      return {
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: JSON.stringify(output, null, 2) }],
          isError: false,
        },
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Tool execution error';
      return {
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: JSON.stringify({ error: msg }) }],
          isError: true,
        },
      };
    }
  }

  return {
    jsonrpc: '2.0',
    id,
    error: { code: -32601, message: `Unsupported MCP method: ${req.method}` },
  };
}

function dispatchMcpTool(
  toolName: string,
  rawArgs: Record<string, unknown>,
  engine: MultifieldSystemEngine
): unknown {
  switch (toolName) {
    case 'list_birth_configurations':
      return engine.listConfigurations().map((c) => ({
        id: c.id,
        name: c.name,
        birthUtcIso: c.birthUtcIso,
        humanDesignType: c.humanDesignType,
        authority: c.authority,
        profile: c.profile,
        definitionType: c.definitionType,
        tropicalSunGate: c.charts.TROPICAL_FUXI.personalitySunGate,
        faganSunGate: c.charts.SIDEREAL_FAGAN_MAWANGDUI.personalitySunGate,
        draconicMeanSunGate: c.charts.DRACONIC_MEAN_KINGWEN.personalitySunGate,
        draconicTrueSunGate: c.charts.DRACONIC_TRUE_TZOLKIN.personalitySunGate,
      }));

    case 'register_birth_configuration': {
      const parsed = z
        .object({
          name: z.string().min(2).max(80),
          birthUtcIso: z.string().min(10).max(40),
          latitude: z.number().min(-90).max(90),
          longitude: z.number().min(-180).max(180),
          notes: z.string().max(300).optional(),
        })
        .parse(rawArgs);
      const rt = engine.registerBirthConfiguration(parsed);
      return {
        config: rt.config,
        constraints: rt.initialTensor.constraints,
        fieldSummaries: rt.initialTensor.fieldSummaries,
      };
    }

    case 'inspect_four_field_tensor': {
      const parsed = z.object({ configId: z.string().optional() }).parse(rawArgs);
      const rt = engine.getRuntime(parsed.configId);
      return {
        configId: rt.config.id,
        epoch: rt.liveTensor.epoch,
        fieldSummaries: rt.liveTensor.fieldSummaries,
        constraints: rt.liveTensor.constraints,
        centerCharge: rt.liveTensor.centerCharge,
        nuclearAttractorLoad: rt.liveTensor.nuclearAttractorLoad,
        constraintImpact: rt.spaceTime.measureConstraintImpact(),
      };
    }

    case 'process_conversational_stimulus': {
      const parsed = z
        .object({
          configId: z.string().optional(),
          utterance: z.string().min(1).max(2000),
          semanticContext: z.string().max(120).optional(),
          hasReproducibleEvidence: z.boolean().optional(),
          autoProposeAccountabilityRecord: z.boolean().optional(),
        })
        .parse(rawArgs);
      return engine.processConversationalTurn(parsed);
    }

    case 'inspect_motivational_state': {
      const parsed = z.object({ configId: z.string().optional() }).parse(rawArgs);
      const rt = engine.getRuntime(parsed.configId);
      return rt.motivationalState;
    }

    case 'query_spacetime_graph': {
      const parsed = z
        .object({
          configId: z.string().optional(),
          query: z.string().max(120).optional(),
          maxNodes: z.number().int().min(4).max(100).optional(),
        })
        .parse(rawArgs);
      return engine.querySpaceTime(parsed.configId, parsed.query, parsed.maxNodes ?? 48);
    }

    case 'get_synthcoin_ledger':
      return engine.getSynthcoinSnapshot();

    case 'propose_synthcoin_transaction': {
      const parsed = z
        .object({
          configId: z.string().optional(),
          exchangeId: z.string().max(80).optional(),
          actionCode: z.enum(ACTION_CODES),
          wordsExchanged: z.string().min(2).max(280),
          associatedBehavior: z.string().min(2).max(240),
          evidence: z.string().max(500),
          semanticContext: z.string().max(120).optional(),
          correctsTransactionId: z.string().max(80).optional(),
        })
        .parse(rawArgs);
      const res = engine.proposeSynthcoinTransaction(parsed);
      if (!res.ok) throw new Error(res.error);
      return res.transaction;
    }

    case 'authorize_synthcoin_transaction': {
      const parsed = z
        .object({
          transactionId: z.string().min(3).max(80),
          decision: z.enum(['AUTHORIZED', 'REJECTED']),
          userConfirmed: z.boolean(),
          rejectionReason: z.string().max(240).optional(),
        })
        .parse(rawArgs);
      const res = engine.resolveSynthcoinTransaction({
        transactionId: parsed.transactionId,
        decision: parsed.decision,
        actor: parsed.userConfirmed ? 'USER' : 'SYSTEM',
        rejectionReason: parsed.rejectionReason,
      });
      if (!res.ok) throw new Error(res.error);
      return res.transaction;
    }

    case 'unlock_synthcoin_rewards': {
      const parsed = z
        .object({
          unlocked: z.boolean(),
          userConfirmed: z.boolean(),
        })
        .parse(rawArgs);
      const res = engine.setRewardsUnlockedByUser(
        parsed.unlocked,
        parsed.userConfirmed ? 'USER' : 'SYSTEM'
      );
      if (!res.ok) throw new Error(res.message);
      return res;
    }

    case 'run_verification_experiments':
      return runVerificationExperiments();

    case 'get_technical_report':
      return buildTechnicalReport(runVerificationExperiments());

    default:
      throw new Error(`Unknown MCP tool: ${toolName}`);
  }
}
