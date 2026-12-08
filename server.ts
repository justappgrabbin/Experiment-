import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { z } from 'zod';
import { MultifieldSystemEngine } from './src/core/engine.ts';
import { runVerificationExperiments } from './src/core/experiments.ts';
import { SYNTHCOIN_SCHEDULE_LIST } from './src/core/synthcoin.ts';
import { buildTechnicalReport } from './src/core/technicalReport.ts';
import { ExperimentReport, SynthcoinActionCode } from './src/core/types.ts';
import { getMcpDiscoveryMetadata, handleMcpJsonRpc } from './src/server/mcp.ts';
import { buildAiPluginManifest, buildOpenApiSpec } from './src/server/openapi.ts';

const PORT = 3000;
const ACTION_CODES = SYNTHCOIN_SCHEDULE_LIST.map((s) => s.code) as [
  SynthcoinActionCode,
  ...SynthcoinActionCode[],
];

const registerConfigSchema = z.object({
  name: z.string().trim().min(2).max(80),
  birthUtcIso: z.string().trim().min(10).max(40),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  notes: z.string().trim().max(300).optional(),
});

const conversationSchema = z.object({
  configId: z.string().trim().max(80).optional(),
  utterance: z.string().trim().min(1).max(2000),
  semanticContext: z.string().trim().max(120).optional(),
  hasReproducibleEvidence: z.boolean().optional(),
  autoProposeAccountabilityRecord: z.boolean().optional(),
});

const proposeSynthcoinSchema = z.object({
  configId: z.string().trim().max(80).optional(),
  exchangeId: z.string().trim().max(80).optional(),
  actionCode: z.enum(ACTION_CODES),
  wordsExchanged: z.string().trim().min(2).max(280),
  associatedBehavior: z.string().trim().min(2).max(240),
  evidence: z.string().trim().max(500),
  semanticContext: z.string().trim().max(120).optional(),
  correctsTransactionId: z.string().trim().max(80).optional(),
});

const resolveSynthcoinSchema = z.object({
  transactionId: z.string().trim().min(3).max(80),
  decision: z.enum(['AUTHORIZED', 'REJECTED']),
  userConfirmed: z.boolean(),
  rejectionReason: z.string().trim().max(240).optional(),
  evidenceOverride: z.string().trim().max(500).optional(),
});

const unlockSynthcoinSchema = z.object({
  unlocked: z.boolean(),
  userConfirmed: z.boolean(),
});

function resolveBaseUrl(req: express.Request): string {
  const envUrl = process.env.APP_URL;
  if (envUrl && /^https?:\/\//i.test(envUrl) && !envUrl.includes('MY_APP_URL')) {
    return envUrl;
  }
  const proto = req.header('x-forwarded-proto') || req.protocol || 'http';
  const host = req.header('x-forwarded-host') || req.get('host') || `localhost:${PORT}`;
  return `${proto}://${host}`;
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '512kb' }));

  // Stateless CORS headers for GPT Actions & MCP HTTP clients (no wildcard credentials)
  app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept, Mcp-Session-Id');
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  const engine = new MultifieldSystemEngine({
    persistFileName: 'store.json',
    seedDefaults: true,
  });

  let cachedExperimentReport: ExperimentReport | null = null;

  // ---------------------------------------------------------------------------
  // Health & Protocol Discovery (GPT Plugin + OpenAPI + MCP)
  // ---------------------------------------------------------------------------
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'multifield-semantic-tensor-lab',
      configurationsLoaded: engine.listConfigurations().length,
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/.well-known/ai-plugin.json', (req, res) => {
    res.json(buildAiPluginManifest(resolveBaseUrl(req)));
  });

  app.get('/openapi.json', (req, res) => {
    res.json(buildOpenApiSpec(resolveBaseUrl(req)));
  });

  app.get('/mcp', (req, res) => {
    res.json(getMcpDiscoveryMetadata(resolveBaseUrl(req)));
  });

  app.post('/mcp', (req, res) => {
    const response = handleMcpJsonRpc(req.body, engine);
    if (response === null) {
      res.status(202).end();
      return;
    }
    res.json(response);
  });

  // ---------------------------------------------------------------------------
  // Core Scientific Workbench REST API
  // ---------------------------------------------------------------------------
  app.get('/api/state', (req, res) => {
    try {
      const configId = typeof req.query.configId === 'string' && req.query.configId.trim()
        ? req.query.configId.trim()
        : undefined;
      res.json(engine.getSystemSnapshot(configId));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to read state';
      res.status(404).json({ error: msg });
    }
  });

  app.get('/api/configs', (_req, res) => {
    res.json({ configurations: engine.listConfigurations() });
  });

  app.post('/api/configs', (req, res) => {
    const parsed = registerConfigSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid birth configuration payload.', issues: parsed.error.issues });
      return;
    }
    try {
      const rt = engine.registerBirthConfiguration(parsed.data);
      engine.setActiveConfig(rt.config.id);
      res.status(201).json({
        config: rt.config,
        snapshot: engine.getSystemSnapshot(rt.config.id),
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to compute birth chart';
      res.status(400).json({ error: msg });
    }
  });

  app.post('/api/configs/select', (req, res) => {
    const parsed = z.object({ configId: z.string().trim().min(2).max(80) }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid configId.' });
      return;
    }
    try {
      engine.setActiveConfig(parsed.data.configId);
      res.json(engine.getSystemSnapshot(parsed.data.configId));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Configuration not found';
      res.status(404).json({ error: msg });
    }
  });

  app.post('/api/conversation', (req, res) => {
    const parsed = conversationSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid conversational input.', issues: parsed.error.issues });
      return;
    }
    try {
      const result = engine.processConversationalTurn(parsed.data);
      res.json({
        ...result,
        snapshot: engine.getSystemSnapshot(parsed.data.configId),
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Conversation processing failed';
      res.status(400).json({ error: msg });
    }
  });

  app.get('/api/spacetime', (req, res) => {
    try {
      const configId = typeof req.query.configId === 'string' && req.query.configId.trim()
        ? req.query.configId.trim()
        : undefined;
      const query = typeof req.query.query === 'string' ? req.query.query.slice(0, 120) : undefined;
      res.json(engine.querySpaceTime(configId, query, 56));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'SpaceTime query error';
      res.status(404).json({ error: msg });
    }
  });

  // ---------------------------------------------------------------------------
  // Synthcoin Accountability & Reward Ledger API
  // ---------------------------------------------------------------------------
  app.get('/api/synthcoin/ledger', (_req, res) => {
    res.json(engine.getSynthcoinSnapshot());
  });

  app.post('/api/synthcoin/unlock', (req, res) => {
    const parsed = unlockSynthcoinSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid unlock payload.', issues: parsed.error.issues });
      return;
    }
    const actor = parsed.data.userConfirmed ? 'USER' : 'SYSTEM';
    const result = engine.setRewardsUnlockedByUser(parsed.data.unlocked, actor);
    if (!result.ok) {
      res.status(403).json({ error: result.message, synthcoin: engine.getSynthcoinSnapshot() });
      return;
    }
    res.json({ ...result, synthcoin: engine.getSynthcoinSnapshot() });
  });

  app.post('/api/synthcoin/propose', (req, res) => {
    const parsed = proposeSynthcoinSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid Synthcoin proposal payload.', issues: parsed.error.issues });
      return;
    }
    try {
      const result = engine.proposeSynthcoinTransaction(parsed.data);
      if (!result.ok) {
        res.status(400).json({ error: result.error });
        return;
      }
      res.status(201).json({
        transaction: result.transaction,
        snapshot: engine.getSystemSnapshot(parsed.data.configId),
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Proposal failed';
      res.status(400).json({ error: msg });
    }
  });

  app.post('/api/synthcoin/resolve', (req, res) => {
    const parsed = resolveSynthcoinSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid resolution payload.', issues: parsed.error.issues });
      return;
    }
    const actor = parsed.data.userConfirmed ? 'USER' : 'SYSTEM';
    const result = engine.resolveSynthcoinTransaction({
      transactionId: parsed.data.transactionId,
      decision: parsed.data.decision,
      actor,
      rejectionReason: parsed.data.rejectionReason,
      evidenceOverride: parsed.data.evidenceOverride,
    });
    if (!result.ok) {
      const status = actor === 'SYSTEM' ? 403 : 400;
      res.status(status).json({ error: result.error, synthcoin: engine.getSynthcoinSnapshot() });
      return;
    }
    res.json({
      transaction: result.transaction,
      snapshot: engine.getSystemSnapshot(),
    });
  });

  // ---------------------------------------------------------------------------
  // Reproducible Verification Experiments & Technical Report
  // ---------------------------------------------------------------------------
  app.post('/api/experiments/run', (_req, res) => {
    cachedExperimentReport = runVerificationExperiments();
    res.json(cachedExperimentReport);
  });

  app.get('/api/experiments/latest', (_req, res) => {
    if (!cachedExperimentReport) {
      cachedExperimentReport = runVerificationExperiments();
    }
    res.json(cachedExperimentReport);
  });

  app.get('/api/report', (_req, res) => {
    if (!cachedExperimentReport) {
      cachedExperimentReport = runVerificationExperiments();
    }
    res.json(buildTechnicalReport(cachedExperimentReport));
  });

  // ---------------------------------------------------------------------------
  // Vite Dev Middleware or Static Production Build
  // ---------------------------------------------------------------------------
  const isProd = process.env.NODE_ENV === 'production';
  const distPath = path.resolve(process.cwd(), 'dist');

  if (!isProd || !fs.existsSync(distPath)) {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Multifield Semantic Tensor Lab running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
