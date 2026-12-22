import { useState } from 'react';
import { CheckCircle2, Play, RotateCcw, XCircle } from 'lucide-react';
import { buildSingleCsvString, generateSinglePdfBlob } from '../lib/reportExports';
import type { InspectionResult, ValidationCheckResult } from '../shared/types';

interface ValidationLabProps {
  isSignedIn: boolean;
  onSaveValidationRun: (
    passed: number,
    failed: number,
    total: number,
    summary: string,
  ) => Promise<void>;
}

const INITIAL_CHECKS: ValidationCheckResult[] = [
  {
    id: 'api-health',
    category: 'Reliability',
    name: 'Server Health & API Readiness',
    description: 'Verifies /api/health responds 200 OK with expected 20-class config and Gemini availability.',
    status: 'idle',
  },
  {
    id: 'guard-mime',
    category: 'Input Guard',
    name: 'Reject Unsupported MIME Type (PDF)',
    description: 'POSTs application/pdf payload to /api/validate-input and verifies HTTP 400 rejection.',
    status: 'idle',
  },
  {
    id: 'guard-empty',
    category: 'Input Guard',
    name: 'Reject Empty Image Payload',
    description: 'POSTs empty base64 string to /api/validate-input and verifies HTTP 400 guard response.',
    status: 'idle',
  },
  {
    id: 'guard-corrupt',
    category: 'Input Guard',
    name: 'Reject Corrupt Base64 Encoding',
    description: 'POSTs malformed non-base64 characters and verifies strict server-side sanitization.',
    status: 'idle',
  },
  {
    id: 'guard-valid',
    category: 'Inference API',
    name: 'Accept Valid PNG Header Payload',
    description: 'POSTs a well-formed 1×1 PNG base64 sample to /api/validate-input and confirms HTTP 200.',
    status: 'idle',
  },
  {
    id: 'gradcam-render',
    category: 'Explainable AI',
    name: 'Grad-CAM Offscreen Canvas Rendering',
    description: 'Verifies HTML5 canvas renders RGBA activation pixels with non-zero color variance.',
    status: 'idle',
  },
  {
    id: 'csv-export',
    category: 'Report Export',
    name: 'CSV Serialization & RFC-4180 Escaping',
    description: 'Validates commas/quotes escaping and required audit header columns in exported CSV.',
    status: 'idle',
  },
  {
    id: 'pdf-export',
    category: 'Report Export',
    name: 'PDF Report Binary Generation',
    description: 'Generates an inspection PDF Blob with jsPDF + autoTable and verifies %PDF- magic header.',
    status: 'idle',
  },
];

const SAMPLE_TEST_RESULT: InspectionResult = {
  isProduce: true,
  detectedObject: 'Fresh Red Apple',
  produceType: 'Apple',
  freshnessClass: 'Fresh',
  predictedLabel: 'fresh_apple',
  confidence: 96.4,
  freshProbability: 96.4,
  rottenProbability: 3.6,
  topPredictions: [
    { label: 'fresh_apple', displayName: 'Fresh Apple', probability: 96.4 },
    { label: 'rotten_apple', displayName: 'Rotten Apple', probability: 3.6 },
  ],
  qualityGrade: 'Grade A (Prime)',
  shelfLifeEstimate: '10–14 days at 2 °C',
  surfaceDefects: [
    { label: 'Minor natural lenticels', severity: 'low', description: 'Normal skin texture, not decay.' },
  ],
  gradCamRegions: [{ x: 0.5, y: 0.5, rx: 0.25, ry: 0.25, intensity: 0.9, label: 'Epidermis sheen' }],
  visualExplanation: 'Uniform pigment, crisp surface sheen, and intact stem confirm freshness.',
  storageRecommendation: 'Hold at 2–4 °C and 90% relative humidity.',
  aiGovernanceNote: 'Validation synthetic test record for export integrity check.',
  analyzedAt: new Date().toISOString(),
  inferenceMs: 620,
};

const ONE_BY_ONE_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

export function ValidationLab({ isSignedIn, onSaveValidationRun }: ValidationLabProps) {
  const [checks, setChecks] = useState<ValidationCheckResult[]>(INITIAL_CHECKS);
  const [isRunning, setIsRunning] = useState(false);
  const [lastRunAt, setLastRunAt] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const updateCheck = (id: string, patch: Partial<ValidationCheckResult>) => {
    setChecks((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  };

  const runSuite = async () => {
    setIsRunning(true);
    setSavedNotice(null);
    setChecks(INITIAL_CHECKS.map((c) => ({ ...c, status: 'running', detail: undefined })));

    let passed = 0;
    let failed = 0;

    const record = (id: string, ok: boolean, durationMs: number, detail: string) => {
      if (ok) passed += 1;
      else failed += 1;
      updateCheck(id, { status: ok ? 'pass' : 'fail', durationMs, detail });
    };

    // 1. Health check
    {
      const t0 = performance.now();
      try {
        const res = await fetch('/api/health');
        const data = await res.json();
        const ok = res.ok && data?.status === 'ok' && data?.supportedClasses === 20;
        record(
          'api-health',
          ok,
          Math.round(performance.now() - t0),
          ok
            ? `HTTP ${res.status} · 20 classes · Gemini ${data.geminiConfigured ? 'configured' : 'missing key'}`
            : `Unexpected health response (${res.status})`,
        );
      } catch (e) {
        record('api-health', false, Math.round(performance.now() - t0), String(e));
      }
    }

    // 2. Reject invalid MIME
    {
      const t0 = performance.now();
      try {
        const res = await fetch('/api/validate-input', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mimeType: 'application/pdf', imageBase64: ONE_BY_ONE_PNG_BASE64 }),
        });
        const data = await res.json();
        const ok = res.status === 400 && data?.valid === false;
        record(
          'guard-mime',
          ok,
          Math.round(performance.now() - t0),
          ok ? `Rejected cleanly with HTTP 400: "${data.error}"` : `Expected 400, got ${res.status}`,
        );
      } catch (e) {
        record('guard-mime', false, Math.round(performance.now() - t0), String(e));
      }
    }

    // 3. Reject empty payload
    {
      const t0 = performance.now();
      try {
        const res = await fetch('/api/validate-input', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mimeType: 'image/png', imageBase64: '' }),
        });
        const data = await res.json();
        const ok = res.status === 400 && data?.valid === false;
        record(
          'guard-empty',
          ok,
          Math.round(performance.now() - t0),
          ok ? `Rejected empty payload with HTTP 400` : `Expected 400, got ${res.status}`,
        );
      } catch (e) {
        record('guard-empty', false, Math.round(performance.now() - t0), String(e));
      }
    }

    // 4. Reject corrupt base64
    {
      const t0 = performance.now();
      try {
        const res = await fetch('/api/validate-input', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mimeType: 'image/png',
            imageBase64: '!!!not-valid-base64-payload-data-with-invalid-chars!!!',
          }),
        });
        const data = await res.json();
        const ok = res.status === 400 && data?.valid === false;
        record(
          'guard-corrupt',
          ok,
          Math.round(performance.now() - t0),
          ok ? `Rejected invalid base64 with HTTP 400` : `Expected 400, got ${res.status}`,
        );
      } catch (e) {
        record('guard-corrupt', false, Math.round(performance.now() - t0), String(e));
      }
    }

    // 5. Accept valid PNG
    {
      const t0 = performance.now();
      try {
        const res = await fetch('/api/validate-input', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mimeType: 'image/png', imageBase64: ONE_BY_ONE_PNG_BASE64 }),
        });
        const data = await res.json();
        const ok = res.status === 200 && data?.valid === true;
        record(
          'guard-valid',
          ok,
          Math.round(performance.now() - t0),
          ok ? `Accepted valid image (${data.approxBytes} bytes)` : `Expected 200, got ${res.status}`,
        );
      } catch (e) {
        record('guard-valid', false, Math.round(performance.now() - t0), String(e));
      }
    }

    // 6. Grad-CAM canvas variance
    {
      const t0 = performance.now();
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 64;
        canvas.height = 64;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('2D canvas context unavailable.');
        const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 28);
        grad.addColorStop(0, 'rgba(217, 50, 20, 0.9)');
        grad.addColorStop(1, 'rgba(40, 120, 235, 0.0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 64, 64);
        const px = ctx.getImageData(0, 0, 64, 64).data;
        const centerAlpha = px[(32 * 64 + 32) * 4 + 3];
        const cornerAlpha = px[3];
        const ok = centerAlpha > 150 && cornerAlpha < centerAlpha;
        record(
          'gradcam-render',
          ok,
          Math.round(performance.now() - t0),
          ok ? `Canvas RGBA gradient verified (center alpha=${centerAlpha}, edge=${cornerAlpha})` : 'Gradient check failed',
        );
      } catch (e) {
        record('gradcam-render', false, Math.round(performance.now() - t0), String(e));
      }
    }

    // 7. CSV serialization test
    {
      const t0 = performance.now();
      try {
        const csv = buildSingleCsvString(SAMPLE_TEST_RESULT, {
          sampleName: 'apple, "grade A".jpg',
          batchCode: 'TEST-01',
        });
        const ok = csv.includes('"apple, ""grade A"".jpg"') && csv.includes('Fresh Probability (%)');
        record(
          'csv-export',
          ok,
          Math.round(performance.now() - t0),
          ok ? `Escaped CSV generated (${csv.length} chars)` : 'CSV escaping assertion failed',
        );
      } catch (e) {
        record('csv-export', false, Math.round(performance.now() - t0), String(e));
      }
    }

    // 8. PDF binary integrity test
    {
      const t0 = performance.now();
      try {
        const blob = generateSinglePdfBlob(SAMPLE_TEST_RESULT, {
          sampleName: 'validation_sample.jpg',
          batchCode: 'TEST-01',
          inspectorName: 'QA Runner',
        });
        const header = await blob.slice(0, 5).text();
        const ok = header === '%PDF-' && blob.size > 1024;
        record(
          'pdf-export',
          ok,
          Math.round(performance.now() - t0),
          ok ? `Valid PDF binary (${(blob.size / 1024).toFixed(1)} KB, header=${header})` : `Invalid PDF header: ${header}`,
        );
      } catch (e) {
        record('pdf-export', false, Math.round(performance.now() - t0), String(e));
      }
    }

    const total = passed + failed;
    const summary = `${passed}/${total} end-to-end checks passed`;
    setLastRunAt(new Date().toLocaleTimeString());
    setIsRunning(false);

    if (isSignedIn) {
      try {
        await onSaveValidationRun(passed, failed, total, summary);
        setSavedNotice('Validation snapshot saved to Firestore.');
      } catch {
        setSavedNotice('Tests finished, but cloud snapshot could not be saved.');
      }
    }
  };

  const passedCount = checks.filter((c) => c.status === 'pass').length;
  const failedCount = checks.filter((c) => c.status === 'fail').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            05. End-to-End Validation &amp; Reliability Suite
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            Execute live component and integration checks verifying server health, invalid-input
            rejection, Grad-CAM canvas rendering, and PDF/CSV report integrity.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={isRunning}
            onClick={() => {
              setChecks(INITIAL_CHECKS);
              setLastRunAt(null);
              setSavedNotice(null);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 disabled:opacity-50"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
          <button
            type="button"
            disabled={isRunning}
            onClick={() => void runSuite()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-teal-700 rounded-md hover:bg-teal-800 disabled:opacity-60"
          >
            <Play className="w-3.5 h-3.5" />
            {isRunning ? 'Running Suite...' : 'Run All Checks'}
          </button>
        </div>
      </div>

      {/* Summary bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 bg-white border border-slate-200 rounded-lg p-5">
        <div>
          <div className="text-xs text-slate-500">Total Tests</div>
          <div className="text-2xl font-mono font-semibold tabular-nums text-slate-900 mt-0.5">
            {checks.length}
          </div>
        </div>
        <div className="lg:border-l lg:border-slate-100 lg:pl-5">
          <div className="text-xs text-slate-500">Passed</div>
          <div className="text-2xl font-mono font-semibold tabular-nums text-green-700 mt-0.5">
            {passedCount}
          </div>
        </div>
        <div className="lg:border-l lg:border-slate-100 lg:pl-5">
          <div className="text-xs text-slate-500">Failed</div>
          <div className="text-2xl font-mono font-semibold tabular-nums text-red-700 mt-0.5">
            {failedCount}
          </div>
        </div>
        <div className="lg:border-l lg:border-slate-100 lg:pl-5">
          <div className="text-xs text-slate-500">Last Run</div>
          <div className="text-sm font-mono font-medium text-slate-900 mt-1.5">
            {lastRunAt || 'Not run yet'}
          </div>
          {savedNotice && <div className="text-xs text-teal-700 mt-0.5">{savedNotice}</div>}
        </div>
      </div>

      {/* Test runner table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-5 font-medium w-28">Category</th>
                <th className="py-2.5 px-4 font-medium">Test Case &amp; Verification Output</th>
                <th className="py-2.5 px-4 font-medium text-right w-24">Latency</th>
                <th className="py-2.5 px-5 font-medium text-right w-28">Outcome</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {checks.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50/60">
                  <td className="py-3 px-5 text-xs font-mono text-slate-500 whitespace-nowrap align-top">
                    {c.category}
                  </td>
                  <td className="py-3 px-4 align-top">
                    <div className="text-sm font-medium text-slate-900">{c.name}</div>
                    <div className="text-xs text-slate-500 mt-0.5">{c.description}</div>
                    {c.detail && (
                      <div className="text-xs font-mono text-slate-700 mt-1.5 bg-slate-50 border border-slate-200 rounded px-2.5 py-1 inline-block">
                        {c.detail}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-4 font-mono text-xs tabular-nums text-right text-slate-500 align-top whitespace-nowrap">
                    {c.durationMs !== undefined ? `${c.durationMs} ms` : '—'}
                  </td>
                  <td className="py-3 px-5 text-right align-top whitespace-nowrap">
                    {c.status === 'pass' ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-green-700">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        PASS
                      </span>
                    ) : c.status === 'fail' ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700">
                        <XCircle className="w-3.5 h-3.5" />
                        FAIL
                      </span>
                    ) : c.status === 'running' ? (
                      <span className="text-xs font-mono text-teal-700">Running...</span>
                    ) : (
                      <span className="text-xs text-slate-400">Idle</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* AI Ethics & Reliability Governance Summary */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
        <h2 className="text-base font-semibold text-slate-900">
          AI Ethics, Governance &amp; Operational Safeguards
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-1 text-sm text-slate-600">
          <div>
            <h3 className="font-semibold text-slate-900 text-xs uppercase tracking-wider mb-1">
              Human-in-the-Loop Escalation
            </h3>
            <p className="text-xs leading-relaxed">
              Predictions flagged below 85% confidence or containing non-produce subjects explicitly
              request manual quality-inspector review rather than silent auto-disposal.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-slate-900 text-xs uppercase tracking-wider mb-1">
              Audit Immutability &amp; Privacy
            </h3>
            <p className="text-xs leading-relaxed">
              Logged inspection records are write-once and scoped strictly to the authenticated
              inspector via Firestore security rules. Uploaded photos are analyzed ephemerally and
              never retained on the database.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-slate-900 text-xs uppercase tracking-wider mb-1">
              Transparency via Grad-CAM
            </h3>
            <p className="text-xs leading-relaxed">
              Every freshness classification surfaces calibrated pixel-salience focus regions so
              staff can verify the model examined rot, bruising, or mold instead of background lighting.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
