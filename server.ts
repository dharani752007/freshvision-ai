import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MAX_IMAGE_BYTES = 8 * 1024 * 1024; // 8 MB decoded ceiling
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const PRODUCE_CLASSES = [
  'fresh_apple',
  'rotten_apple',
  'fresh_banana',
  'rotten_banana',
  'fresh_tomato',
  'rotten_tomato',
  'fresh_orange',
  'rotten_orange',
  'fresh_potato',
  'rotten_potato',
  'fresh_cucumber',
  'rotten_cucumber',
  'fresh_bell_pepper',
  'rotten_bell_pepper',
  'fresh_strawberry',
  'rotten_strawberry',
  'fresh_carrot',
  'rotten_carrot',
  'fresh_grape',
  'rotten_grape',
] as const;

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const INSPECTION_SCHEMA = {
  type: 'object',
  properties: {
    isProduce: {
      type: 'boolean',
      description: 'True if the image clearly shows a fruit or vegetable; false otherwise (e.g., object, person, blank image, diagram, vehicle).',
    },
    detectedObject: {
      type: 'string',
      description: 'Plain-language name of the main subject seen in the photograph.',
    },
    produceType: {
      type: 'string',
      description: 'Produce type name in title case (e.g., Apple, Banana, Tomato, Orange, Potato, Cucumber, Bell Pepper, Strawberry, Carrot, Grape, or another specific produce name, or "Not Produce").',
    },
    freshnessClass: {
      type: 'string',
      enum: ['Fresh', 'Rotten', 'Unknown'],
      description: 'Primary freshness classification.',
    },
    predictedLabel: {
      type: 'string',
      description: `Closest snake_case label from the 20-class taxonomy (${PRODUCE_CLASSES.join(', ')}) or "other_fresh"/"other_rotten"/"non_produce".`,
    },
    confidence: {
      type: 'number',
      description: 'Overall prediction confidence percentage from 0 to 100.',
    },
    freshProbability: {
      type: 'number',
      description: 'Estimated probability percentage that the produce is Fresh (0 to 100).',
    },
    rottenProbability: {
      type: 'number',
      description: 'Estimated probability percentage that the produce is Rotten (0 to 100).',
    },
    topPredictions: {
      type: 'array',
      description: 'Top 4 ranked candidate classes from the 20-class produce taxonomy, summing approximately to 100.',
      items: {
        type: 'object',
        properties: {
          label: { type: 'string' },
          displayName: { type: 'string' },
          probability: { type: 'number' },
        },
        required: ['label', 'displayName', 'probability'],
      },
    },
    qualityGrade: {
      type: 'string',
      enum: ['Grade A (Prime)', 'Grade B (Acceptable)', 'Reject (Spoiled)', 'N/A'],
    },
    shelfLifeEstimate: {
      type: 'string',
      description: 'Concise practical shelf-life estimate with storage condition (e.g., "6-8 days at 4 °C" or "Immediate disposal").',
    },
    surfaceDefects: {
      type: 'array',
      description: 'Observed surface indicators (e.g., fungal mold, brown rot lesion, bruising, shriveling, skin split, or none if spotless).',
      items: {
        type: 'object',
        properties: {
          label: { type: 'string' },
          severity: { type: 'string', enum: ['low', 'moderate', 'severe'] },
          description: { type: 'string' },
        },
        required: ['label', 'severity', 'description'],
      },
    },
    gradCamRegions: {
      type: 'array',
      description: 'Up to 6 normalized [0..1] image regions representing where a Grad-CAM saliency map activates most strongly to support the classification (defect patches, mold, necrosis, stem rot for Rotten; intact skin sheen, healthy calyx/stem, uniform pigment for Fresh). Return an empty array if isProduce is false.',
      items: {
        type: 'object',
        properties: {
          x: { type: 'number', description: 'Center X coordinate normalized 0..1 from left edge.' },
          y: { type: 'number', description: 'Center Y coordinate normalized 0..1 from top edge.' },
          rx: { type: 'number', description: 'Horizontal radius normalized 0.05..0.38.' },
          ry: { type: 'number', description: 'Vertical radius normalized 0.05..0.38.' },
          intensity: { type: 'number', description: 'Activation strength 0.2..1.0.' },
          label: { type: 'string', description: 'Short anatomical/defect label for this focus region.' },
        },
        required: ['x', 'y', 'rx', 'ry', 'intensity', 'label'],
      },
    },
    visualExplanation: {
      type: 'string',
      description: '2-3 concise clinical sentences explaining the exact visual cues driving the Fresh vs Rotten decision.',
    },
    storageRecommendation: {
      type: 'string',
      description: 'Actionable handling or cold-chain storage recommendation for retail/warehouse staff.',
    },
    aiGovernanceNote: {
      type: 'string',
      description: 'Brief human-in-the-loop quality control or lighting/angle caveat.',
    },
  },
  required: [
    'isProduce',
    'detectedObject',
    'produceType',
    'freshnessClass',
    'predictedLabel',
    'confidence',
    'freshProbability',
    'rottenProbability',
    'topPredictions',
    'qualityGrade',
    'shelfLifeEstimate',
    'surfaceDefects',
    'gradCamRegions',
    'visualExplanation',
    'storageRecommendation',
    'aiGovernanceNote',
  ],
};

function clamp(n: number, min: number, max: number): number {
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min;
}

function validateImagePayload(body: unknown): {
  ok: true;
  imageBase64: string;
  mimeType: string;
  fileName?: string;
} | {
  ok: false;
  status: number;
  error: string;
} {
  if (!body || typeof body !== 'object') {
    return { ok: false, status: 400, error: 'Request body must be a JSON object.' };
  }
  const { imageBase64, mimeType, fileName } = body as Record<string, unknown>;
  if (typeof mimeType !== 'string' || !ALLOWED_MIME_TYPES.has(mimeType)) {
    return {
      ok: false,
      status: 400,
      error: 'Unsupported image format. Please upload a JPEG, PNG, WebP, or GIF image.',
    };
  }
  if (typeof imageBase64 !== 'string' || imageBase64.trim().length < 32) {
    return { ok: false, status: 400, error: 'Image payload is missing or empty.' };
  }
  const cleaned = imageBase64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '').replace(/\s+/g, '');
  if (!/^[A-Za-z0-9+/=]+$/.test(cleaned)) {
    return { ok: false, status: 400, error: 'Image data is not valid base64 encoding.' };
  }
  const approxBytes = Math.floor((cleaned.length * 3) / 4);
  if (approxBytes > MAX_IMAGE_BYTES) {
    return { ok: false, status: 413, error: 'Image exceeds the 8 MB maximum inspection size.' };
  }
  return {
    ok: true,
    imageBase64: cleaned,
    mimeType,
    fileName: typeof fileName === 'string' ? fileName.slice(0, 120) : undefined,
  };
}

function sanitizeResult(raw: Record<string, unknown>, inferenceMs: number, fileName?: string) {
  const isProduce = Boolean(raw.isProduce);
  const freshProb = clamp(Number(raw.freshProbability ?? (isProduce ? 50 : 0)), 0, 100);
  const rottenProb = clamp(Number(raw.rottenProbability ?? (isProduce ? 100 - freshProb : 0)), 0, 100);
  const probSum = freshProb + rottenProb;
  const normFresh = isProduce && probSum > 0 ? Math.round((freshProb / probSum) * 1000) / 10 : 0;
  const normRotten = isProduce && probSum > 0 ? Math.round((100 - normFresh) * 10) / 10 : 0;

  const rawFreshness = raw.freshnessClass;
  const freshnessClass =
    !isProduce
      ? 'Unknown'
      : rawFreshness === 'Fresh' || rawFreshness === 'Rotten'
        ? rawFreshness
        : normFresh >= normRotten
          ? 'Fresh'
          : 'Rotten';

  const confidence = isProduce
    ? Math.round(clamp(Number(raw.confidence ?? Math.max(normFresh, normRotten)), 0, 100) * 10) / 10
    : Math.round(clamp(Number(raw.confidence ?? 0), 0, 100) * 10) / 10;

  const rawGrade = raw.qualityGrade;
  const qualityGrade =
    !isProduce
      ? 'N/A'
      : rawGrade === 'Grade A (Prime)' || rawGrade === 'Grade B (Acceptable)' || rawGrade === 'Reject (Spoiled)'
        ? rawGrade
        : freshnessClass === 'Rotten'
          ? 'Reject (Spoiled)'
          : confidence >= 88
            ? 'Grade A (Prime)'
            : 'Grade B (Acceptable)';

  const regionsRaw = Array.isArray(raw.gradCamRegions) ? raw.gradCamRegions.slice(0, 6) : [];
  const gradCamRegions = isProduce
    ? regionsRaw
        .filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object'))
        .map((r) => ({
          x: Math.round(clamp(Number(r.x), 0.05, 0.95) * 1000) / 1000,
          y: Math.round(clamp(Number(r.y), 0.05, 0.95) * 1000) / 1000,
          rx: Math.round(clamp(Number(r.rx), 0.05, 0.4) * 1000) / 1000,
          ry: Math.round(clamp(Number(r.ry), 0.05, 0.4) * 1000) / 1000,
          intensity: Math.round(clamp(Number(r.intensity), 0.15, 1) * 100) / 100,
          label: String(r.label ?? 'Key feature').slice(0, 60),
        }))
    : [];

  const defectsRaw = Array.isArray(raw.surfaceDefects) ? raw.surfaceDefects.slice(0, 6) : [];
  const surfaceDefects = defectsRaw
    .filter((d): d is Record<string, unknown> => Boolean(d && typeof d === 'object'))
    .map((d) => ({
      label: String(d.label ?? 'Surface observation').slice(0, 64),
      severity:
        d.severity === 'severe' || d.severity === 'moderate' || d.severity === 'low'
          ? d.severity
          : 'low',
      description: String(d.description ?? '').slice(0, 220),
    }));

  const predsRaw = Array.isArray(raw.topPredictions) ? raw.topPredictions.slice(0, 4) : [];
  const topPredictions = predsRaw
    .filter((p): p is Record<string, unknown> => Boolean(p && typeof p === 'object'))
    .map((p) => ({
      label: String(p.label ?? 'unknown').slice(0, 48),
      displayName: String(p.displayName ?? p.label ?? 'Unknown').slice(0, 64),
      probability: Math.round(clamp(Number(p.probability), 0, 100) * 10) / 10,
    }));

  return {
    isProduce,
    detectedObject: String(raw.detectedObject ?? (isProduce ? 'Produce specimen' : 'Unrecognized object')).slice(0, 120),
    produceType: String(raw.produceType ?? (isProduce ? 'Produce' : 'Not Produce')).slice(0, 64),
    freshnessClass,
    predictedLabel: String(raw.predictedLabel ?? (isProduce ? 'unknown' : 'non_produce')).slice(0, 64),
    confidence,
    freshProbability: normFresh,
    rottenProbability: normRotten,
    topPredictions,
    qualityGrade,
    shelfLifeEstimate: String(raw.shelfLifeEstimate ?? 'Manual review required').slice(0, 120),
    surfaceDefects,
    gradCamRegions,
    visualExplanation: String(raw.visualExplanation ?? 'No visual explanation returned.').slice(0, 600),
    storageRecommendation: String(raw.storageRecommendation ?? 'Follow standard cold-chain inspection procedure.').slice(0, 320),
    aiGovernanceNote: String(
      raw.aiGovernanceNote ?? 'Automated screening supports—but does not replace—certified food safety inspection.',
    ).slice(0, 320),
    analyzedAt: new Date().toISOString(),
    inferenceMs,
    fileName,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '12mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      service: 'FreshVision AI Inspection Server',
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 0),
      maxImageBytes: MAX_IMAGE_BYTES,
      supportedClasses: PRODUCE_CLASSES.length,
      timestamp: new Date().toISOString(),
    });
  });

  app.post('/api/validate-input', (req: Request, res: Response) => {
    const check = validateImagePayload(req.body);
    if (!check.ok) {
      res.status(check.status).json({ valid: false, error: check.error });
      return;
    }
    res.json({
      valid: true,
      mimeType: check.mimeType,
      approxBytes: Math.floor((check.imageBase64.length * 3) / 4),
    });
  });

  app.post('/api/inspect', async (req: Request, res: Response) => {
    const validated = validateImagePayload(req.body);
    if (!validated.ok) {
      res.status(validated.status).json({ error: validated.error });
      return;
    }

    if (!process.env.GEMINI_API_KEY || !process.env.GEMINI_API_KEY.trim()) {
      res.status(503).json({
        error: 'The inspection API key is not configured. Please check your GEMINI_API_KEY secret in Settings > Secrets.',
      });
      return;
    }

    const startTime = Date.now();
    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          'You are a precision agricultural food quality computer vision inspector trained on a 20-class produce freshness dataset (Fresh & Rotten classes for Apple, Banana, Tomato, Orange, Potato, Cucumber, Bell Pepper, Strawberry, Carrot, and Grape). Carefully examine the image for surface mold, fungal mycelium, sunken necrotic brown lesions, black bruising, skin splitting, shriveling, wet soft rot, discoloration, and calyx/stem decay. For non-produce photos (people, electronics, vehicles, furniture, blank frames, screenshots), set isProduce to false, freshnessClass to "Unknown", qualityGrade to "N/A", and gradCamRegions to []. When isProduce is true, provide accurate normalized [0..1] gradCamRegions centered precisely on the visual cues driving your classification (actual rot/mold/bruise locations for Rotten specimens, or primary glossy epidermis/stem/calyx health zones for Fresh specimens). Be strictly calibrated and honest about uncertainty.',
        input: [
          {
            type: 'image',
            mime_type: validated.mimeType,
            data: validated.imageBase64,
          },
          {
            type: 'text',
            text: 'Inspect this image for produce identification, Fresh vs Rotten freshness classification, confidence distribution across the 20-class taxonomy, surface defects, Grad-CAM activation regions (normalized x,y,rx,ry), shelf-life estimate, and cold-chain handling recommendation. Respond strictly with JSON matching the schema.',
          },
        ],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: INSPECTION_SCHEMA,
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'The model returned an empty inspection response. Please try again.' });
        return;
      }

      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        res.status(502).json({ error: 'Unable to parse structured inspection output. Please retry with a clearer photo.' });
        return;
      }

      const result = sanitizeResult(parsed, Date.now() - startTime, validated.fileName);
      res.json(result);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('FreshVision /api/inspect error:', msg);
      if (/403|PERMISSION_DENIED|API_KEY_INVALID/i.test(msg)) {
        res.status(403).json({
          error: 'API authentication failed. Please check the API key configured in Settings > Secrets.',
        });
        return;
      }
      if (/429|RESOURCE_EXHAUSTED|quota/i.test(msg)) {
        res.status(429).json({
          error: 'Rate limit or quota reached for image analysis. Please wait a moment and try again.',
        });
        return;
      }
      res.status(500).json({
        error: `Inspection analysis failed: ${msg.slice(0, 220)}`,
      });
    }
  });

  // Catch malformed JSON payloads cleanly
  app.use((err: unknown, _req: Request, res: Response, next: (e?: unknown) => void) => {
    if (err instanceof SyntaxError && 'status' in err && (err as { status?: number }).status === 400) {
      res.status(400).json({ error: 'Malformed JSON request body.' });
      return;
    }
    next(err);
  });

  const distPath = path.resolve(__dirname, 'dist');
  const prodDistPath = fs.existsSync(path.join(distPath, 'index.html'))
    ? distPath
    : path.resolve(__dirname);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(prodDistPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(prodDistPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FreshVision AI server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start FreshVision AI server:', err);
  process.exit(1);
});
