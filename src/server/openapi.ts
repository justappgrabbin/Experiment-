import { SYNTHCOIN_SCHEDULE_LIST } from '../core/synthcoin.ts';

/**
 * Generates the GPT Plugin / ChatGPT Action manifest at /.well-known/ai-plugin.json.
 */
export function buildAiPluginManifest(baseUrl: string) {
  const normalizedBase = baseUrl.replace(/\/+$/, '');
  return {
    schema_version: 'v1',
    name_for_human: 'Multifield Semantic Tensor Lab',
    name_for_model: 'multifield_semantic_tensor',
    description_for_human:
      'Executable four-field Human Design Black Book x SpaceTime semantic tensor engine with accountability-first Synthcoin ledger.',
    description_for_model:
      'Use this tool to compute four-chart Human Design Black Book configurations (Tropical/Fu Xi, Sidereal Fagan/Mawangdui, Draconic Mean/King Wen, Draconic True/Tzolk\'in), inspect the 4-field SpaceTime semantic tensor (Personality Crystal, Design Crystal, Magnetic Monopole, Nuclear Hexagram Activation), process conversational stimuli, inspect 12 non-phenomenal computational motivational states, query SpaceTime N4L graphs, run verification experiments, and propose Synthcoin accountability records. NEVER self-authorize positive Synthcoin rewards without explicit human user confirmation.',
    auth: {
      type: 'none',
    },
    api: {
      type: 'openapi',
      url: `${normalizedBase}/openapi.json`,
      is_user_authenticated: false,
    },
    logo_url: `${normalizedBase}/favicon.ico`,
    contact_email: 'research@multifield-tensor.local',
    legal_info_url: `${normalizedBase}/api/report`,
  };
}

/**
 * Generates an OpenAPI 3.1.0 specification for ChatGPT Actions / GPT Plugins and API tooling.
 */
export function buildOpenApiSpec(baseUrl: string) {
  const normalizedBase = baseUrl.replace(/\/+$/, '');
  const actionCodes = SYNTHCOIN_SCHEDULE_LIST.map((s) => s.code);

  return {
    openapi: '3.1.0',
    info: {
      title: 'Multifield Semantic Tensor & Synthcoin Accountability API',
      version: '1.0.0',
      description:
        'Executable four-field computational state space derived from Human Design\'s Black Book and Mark Burgess\'s Semantic Spacetime (SST), integrated with the accountability-first Synthcoin protocol.',
    },
    servers: [{ url: normalizedBase }],
    paths: {
      '/api/state': {
        get: {
          operationId: 'getSystemState',
          summary: 'Inspect active birth-chart configuration, four-field tensor, SpaceTime graph, motivation, and Synthcoin ledger',
          parameters: [
            {
              name: 'configId',
              in: 'query',
              required: false,
              schema: { type: 'string' },
              description: 'Optional birth-chart configuration ID to inspect.',
            },
          ],
          responses: {
            '200': { description: 'Complete inspectable system state snapshot.' },
          },
        },
      },
      '/api/configs': {
        get: {
          operationId: 'listBirthConfigurations',
          summary: 'List all registered four-chart birth configurations',
          responses: {
            '200': { description: 'Array of computed BirthChartConfiguration objects.' },
          },
        },
        post: {
          operationId: 'registerBirthConfiguration',
          summary: 'Compute and register a new four-chart configuration (Tropical, Sidereal Fagan, Draconic Mean, Draconic True)',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['name', 'birthUtcIso', 'latitude', 'longitude'],
                  properties: {
                    name: { type: 'string', minLength: 2, maxLength: 80 },
                    birthUtcIso: { type: 'string', description: 'ISO-8601 UTC timestamp, e.g., 1987-01-03T20:00:00.000Z' },
                    latitude: { type: 'number', minimum: -90, maximum: 90 },
                    longitude: { type: 'number', minimum: -180, maximum: 180 },
                    notes: { type: 'string', maxLength: 300 },
                  },
                },
              },
            },
          },
          responses: {
            '201': { description: 'Registered BirthChartConfiguration and initial Four-Field tensor summary.' },
          },
        },
      },
      '/api/conversation': {
        post: {
          operationId: 'processConversationalStimulus',
          summary: 'Process conversational words through SpaceTime addressing, four-field tensor constraints, nuclear hexagram activation, and computational motivation',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['utterance'],
                  properties: {
                    configId: { type: 'string' },
                    utterance: { type: 'string', minLength: 1, maxLength: 2000 },
                    semanticContext: { type: 'string', maxLength: 120 },
                    hasReproducibleEvidence: { type: 'boolean' },
                    autoProposeAccountabilityRecord: { type: 'boolean' },
                  },
                },
              },
            },
          },
          responses: {
            '200': { description: 'Exchange result, nuclear activation flux, 12-dimension computational motivational state, and updated adaptive memory.' },
          },
        },
      },
      '/api/spacetime': {
        get: {
          operationId: 'querySpaceTimeGraph',
          summary: 'Query the Semantic Spacetime (SST) graph and N4L representation for a configuration',
          parameters: [
            { name: 'configId', in: 'query', required: false, schema: { type: 'string' } },
            { name: 'query', in: 'query', required: false, schema: { type: 'string' } },
          ],
          responses: {
            '200': { description: 'Filtered SpaceTime nodes, 4-STType links, and N4L excerpt.' },
          },
        },
      },
      '/api/synthcoin/ledger': {
        get: {
          operationId: 'getSynthcoinLedger',
          summary: 'Inspect the immutable Synthcoin schedule, unlock state, balances, and append-only transaction history',
          responses: {
            '200': { description: 'Complete SynthcoinLedgerSnapshot.' },
          },
        },
      },
      '/api/synthcoin/propose': {
        post: {
          operationId: 'proposeSynthcoinTransaction',
          summary: 'Create a PROPOSED Synthcoin record with verifiable evidence (never self-authorized)',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['actionCode', 'wordsExchanged', 'associatedBehavior', 'evidence'],
                  properties: {
                    configId: { type: 'string' },
                    exchangeId: { type: 'string' },
                    actionCode: { type: 'string', enum: actionCodes },
                    wordsExchanged: { type: 'string', maxLength: 280 },
                    associatedBehavior: { type: 'string', maxLength: 240 },
                    evidence: { type: 'string', maxLength: 500 },
                    semanticContext: { type: 'string', maxLength: 120 },
                    correctsTransactionId: { type: 'string' },
                  },
                },
              },
            },
          },
          responses: {
            '201': { description: 'Proposed SynthcoinTransaction awaiting explicit human user authorization.' },
          },
        },
      },
      '/api/synthcoin/resolve': {
        post: {
          operationId: 'resolveSynthcoinTransaction',
          summary: 'Explicit human user authorization or rejection of a PROPOSED Synthcoin transaction',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['transactionId', 'decision', 'userConfirmed'],
                  properties: {
                    transactionId: { type: 'string' },
                    decision: { type: 'string', enum: ['AUTHORIZED', 'REJECTED'] },
                    userConfirmed: {
                      type: 'boolean',
                      description: 'Must be true ONLY when a human user explicitly authorizes or rejects this transaction.',
                    },
                    rejectionReason: { type: 'string', maxLength: 240 },
                  },
                },
              },
            },
          },
          responses: {
            '200': { description: 'Finalized SynthcoinTransaction and updated balance.' },
          },
        },
      },
      '/api/experiments/run': {
        post: {
          operationId: 'runVerificationExperiments',
          summary: 'Execute the full reproducible verification experiment suite across all 4 birth charts and 4 architectural baselines',
          responses: {
            '200': { description: 'Complete ExperimentReport with assertions, cross-chart table, and baseline comparisons.' },
          },
        },
      },
      '/api/report': {
        get: {
          operationId: 'getTechnicalReport',
          summary: 'Retrieve the mathematical representation, reference repository audit, and technical report',
          responses: {
            '200': { description: 'TechnicalReportDocument JSON.' },
          },
        },
      },
    },
  };
}
