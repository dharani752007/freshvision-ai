import { useCallback, useRef, useState } from 'react';
import {
  AlertCircle,
  BookmarkCheck,
  BookmarkPlus,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  Scan,
  ShieldAlert,
  Upload,
  XCircle,
} from 'lucide-react';
import { GradCamViewer, type GradCamViewerHandle } from './GradCamViewer';
import { LAB_SAMPLES, type LabSample } from '../shared/sampleAssets';
import { downloadSingleCsv, downloadSinglePdf } from '../lib/reportExports';
import type { InspectionResult } from '../shared/types';

interface InspectWorkspaceProps {
  inspectorName: string;
  isSignedIn: boolean;
  onRequireSignIn: () => void;
  onSaveResult: (
    result: InspectionResult,
    meta: { sampleName: string; batchCode: string; source: 'upload' | 'sample' | 'camera' },
  ) => Promise<void>;
  onResultReady?: (hasResult: boolean) => void;
  externalViewerRef?: React.MutableRefObject<GradCamViewerHandle | null>;
}

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_FILE_BYTES = 8 * 1024 * 1024;

function fileToBase64(file: File): Promise<{ dataUrl: string; base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result);
      const base64 = dataUrl.split(',')[1] || '';
      resolve({ dataUrl, base64, mimeType: file.type || 'image/jpeg' });
    };
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.readAsDataURL(file);
  });
}

async function urlToBase64(url: string): Promise<{ dataUrl: string; base64: string; mimeType: string }> {
  const res = await fetch(url);
  if (!res.ok) throw new Error('Failed to load sample specimen image.');
  const blob = await res.blob();
  const mimeType = blob.type && ACCEPTED_TYPES.includes(blob.type) ? blob.type : 'image/jpeg';
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result);
      const base64 = dataUrl.split(',')[1] || '';
      resolve({ dataUrl, base64, mimeType });
    };
    reader.onerror = () => reject(new Error('Failed to encode sample image.'));
    reader.readAsDataURL(blob);
  });
}

export function InspectWorkspace({
  inspectorName,
  isSignedIn,
  onRequireSignIn,
  onSaveResult,
  onResultReady,
}: InspectWorkspaceProps) {
  const viewerRef = useRef<GradCamViewerHandle | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedSampleId, setSelectedSampleId] = useState<string>(LAB_SAMPLES[0].id);
  const [imageSrc, setImageSrc] = useState<string>(LAB_SAMPLES[0].imageUrl);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [imageMime, setImageMime] = useState<string>('image/jpeg');
  const [sampleName, setSampleName] = useState<string>(LAB_SAMPLES[0].fileName);
  const [batchCode, setBatchCode] = useState<string>(LAB_SAMPLES[0].batchCode);
  const [source, setSource] = useState<'upload' | 'sample'>('sample');
  const [dimensions, setDimensions] = useState<{ w: number; h: number } | null>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<InspectionResult | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);

  const runInspection = useCallback(
    async (opts?: {
      overrideBase64?: string;
      overrideMime?: string;
      overrideName?: string;
      overrideUrl?: string;
      overrideBatch?: string;
      overrideSource?: 'upload' | 'sample';
    }) => {
      setErrorMsg(null);
      setIsAnalyzing(true);
      setSavedFlag(false);

      try {
        let base64 = opts?.overrideBase64 ?? imageBase64;
        let mimeType = opts?.overrideMime ?? imageMime;
        const activeName = opts?.overrideName ?? sampleName;
        const activeUrl = opts?.overrideUrl ?? imageSrc;
        const activeBatch = opts?.overrideBatch ?? batchCode;
        const activeSource = opts?.overrideSource ?? source;

        if (!base64) {
          const encoded = await urlToBase64(activeUrl);
          base64 = encoded.base64;
          mimeType = encoded.mimeType;
          setImageBase64(base64);
          setImageMime(mimeType);
        }

        const res = await fetch('/api/inspect', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageBase64: base64,
            mimeType,
            fileName: activeName,
          }),
        });

        const payload = await res.json();
        if (!res.ok) {
          throw new Error(payload?.error || `Inspection request failed (${res.status}).`);
        }

        const enriched: InspectionResult = {
          ...payload,
          imageWidth: dimensions?.w,
          imageHeight: dimensions?.h,
          fileName: activeName,
        };
        setResult(enriched);
        onResultReady?.(true);

        if (isSignedIn) {
          setIsSaving(true);
          try {
            await onSaveResult(enriched, {
              sampleName: activeName,
              batchCode: activeBatch,
              source: activeSource,
            });
            setSavedFlag(true);
          } catch (saveErr) {
            console.warn('Auto-save failed:', saveErr);
          } finally {
            setIsSaving(false);
          }
        }
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Unable to analyze image. Please try again.');
      } finally {
        setIsAnalyzing(false);
      }
    },
    [batchCode, dimensions, imageBase64, imageMime, imageSrc, isSignedIn, onResultReady, onSaveResult, sampleName, source],
  );

  const handleFileSelected = useCallback(
    async (file: File) => {
      setErrorMsg(null);
      if (!ACCEPTED_TYPES.includes(file.type)) {
        setErrorMsg(
          `Unsupported file format "${file.type || 'unknown'}". Upload a JPEG, PNG, WebP, or GIF image.`,
        );
        return;
      }
      if (file.size > MAX_FILE_BYTES) {
        setErrorMsg(
          `File size (${(file.size / (1024 * 1024)).toFixed(1)} MB) exceeds the 8 MB limit.`,
        );
        return;
      }
      try {
        const { dataUrl, base64, mimeType } = await fileToBase64(file);
        setSelectedSampleId('');
        setImageSrc(dataUrl);
        setImageBase64(base64);
        setImageMime(mimeType);
        setSampleName(file.name);
        setSource('upload');
        setResult(null);
        setSavedFlag(false);
        await runInspection({
          overrideBase64: base64,
          overrideMime: mimeType,
          overrideName: file.name,
          overrideUrl: dataUrl,
          overrideSource: 'upload',
        });
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Failed to read uploaded image.');
      }
    },
    [runInspection],
  );

  const handleSelectSample = (sample: LabSample) => {
    setErrorMsg(null);
    setSelectedSampleId(sample.id);
    setImageSrc(sample.imageUrl);
    setImageBase64(null);
    setImageMime('image/jpeg');
    setSampleName(sample.fileName);
    setBatchCode(sample.batchCode);
    setSource('sample');
    setResult(null);
    setSavedFlag(false);
  };

  const handleManualSave = async () => {
    if (!result) return;
    if (!isSignedIn) {
      onRequireSignIn();
      return;
    }
    setIsSaving(true);
    try {
      await onSaveResult(result, { sampleName, batchCode, source });
      setSavedFlag(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not save inspection record.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleExportPdf = () => {
    if (!result) return;
    const orig = viewerRef.current?.getOriginalDataUrl();
    const grad = viewerRef.current?.getCompositeDataUrl();
    downloadSinglePdf(result, {
      sampleName,
      batchCode,
      inspectorName,
      originalDataUrl: orig,
      gradCamDataUrl: grad,
    });
  };

  const handleExportCsv = () => {
    if (!result) return;
    downloadSingleCsv(result, { sampleName, batchCode });
  };

  const handleDims = useCallback((w: number, h: number) => {
    setDimensions({ w, h });
  }, []);

  return (
    <div className="space-y-6">
      {/* Compact page intro */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 text-balance">
            Food Freshness Inspection
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            Upload a fruit or vegetable photograph—or select a lab reference specimen—to classify
            Fresh vs. Rotten status, inspect Grad-CAM saliency regions, and export PDF or CSV reports.
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs text-slate-500 font-mono tabular-nums shrink-0">
          <span>20 Classes</span>
          <span aria-hidden="true">·</span>
          <span>224×224 Pipeline</span>
          <span aria-hidden="true">·</span>
          <span>Grad-CAM + PDF/CSV</span>
        </div>
      </div>

      {/* Main asymmetric workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Control Column */}
        <aside className="lg:col-span-4 space-y-5">
          {/* Upload card */}
          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">1. Specimen Input</h2>
              <span className="text-xs text-slate-500">JPEG · PNG · WebP</span>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const f = e.dataTransfer.files?.[0];
                if (f) void handleFileSelected(f);
              }}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              className={`border border-dashed rounded-md p-5 text-center transition-colors cursor-pointer ${
                isDragging
                  ? 'border-teal-700 bg-teal-50/70'
                  : 'border-slate-300 bg-slate-50/60 hover:border-teal-600 hover:bg-slate-50'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleFileSelected(f);
                  e.target.value = '';
                }}
              />
              <Upload className="w-5 h-5 text-teal-700 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-900">
                Drop produce image or browse
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Up to 8 MB · Non-produce images are flagged automatically
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 pt-1">
              <label className="block">
                <span className="text-xs font-medium text-slate-600 block mb-1">
                  Warehouse / Lot Batch Code
                </span>
                <input
                  type="text"
                  value={batchCode}
                  maxLength={48}
                  onChange={(e) => setBatchCode(e.target.value)}
                  placeholder="LOT-APL-104"
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-md text-slate-900 focus:border-teal-700 focus:outline-none"
                />
              </label>

              <button
                type="button"
                disabled={isAnalyzing}
                onClick={() => void runInspection()}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-teal-700 rounded-md hover:bg-teal-800 disabled:opacity-60 transition-colors"
              >
                <Scan className="w-4 h-4" />
                {isAnalyzing ? 'Inspecting Specimen...' : 'Analyze Freshness'}
              </button>
            </div>
          </div>

          {/* Reference lab specimens */}
          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">2. Lab Reference Specimens</h2>
              <span className="text-xs text-slate-500">Click to load</span>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {LAB_SAMPLES.map((sample) => {
                const isActive = selectedSampleId === sample.id;
                return (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => handleSelectSample(sample)}
                    className={`text-left rounded-md overflow-hidden border transition-colors ${
                      isActive
                        ? 'border-teal-700 ring-1 ring-teal-700 bg-teal-50/40'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="aspect-square bg-slate-100 overflow-hidden">
                      <img
                        src={sample.imageUrl}
                        alt={sample.label}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="px-2.5 py-2">
                      <div className="text-xs font-semibold text-slate-900 truncate">
                        {sample.produceType}
                      </div>
                      <div
                        className={`text-[11px] font-medium ${
                          sample.expectedClass === 'Fresh' ? 'text-green-700' : 'text-red-700'
                        }`}
                      >
                        {sample.expectedClass} specimen
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Right Stage & Verdict Column */}
        <section className="lg:col-span-8 space-y-5">
          {errorMsg && (
            <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-700" />
              <div className="min-w-0">
                <p className="font-semibold">Inspection could not complete</p>
                <p className="mt-0.5 text-red-700">{errorMsg}</p>
              </div>
            </div>
          )}

          {/* Grad-CAM Canvas Viewer */}
          <GradCamViewer
            ref={viewerRef}
            imageSrc={imageSrc}
            regions={result?.gradCamRegions ?? []}
            freshnessClass={result?.freshnessClass ?? null}
            isAnalyzing={isAnalyzing}
            isProduce={result?.isProduce ?? true}
            onImageDimensions={handleDims}
          />

          {/* Analysis Verdict & Reports */}
          {!result && !isAnalyzing ? (
            <div className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Ready for inspection</h3>
                <p className="text-sm text-slate-600 mt-1">
                  Loaded <span className="font-mono text-slate-900">{sampleName}</span>
                  {dimensions ? ` (${dimensions.w}×${dimensions.h} px)` : ''}. Click{' '}
                  <span className="font-medium text-slate-900">Analyze Freshness</span> to run
                  classification and generate the Grad-CAM heatmap.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void runInspection()}
                className="px-4 py-2 text-sm font-semibold text-white bg-teal-700 rounded-md hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0"
              >
                Run Inspection
              </button>
            </div>
          ) : result ? (
            <div className="space-y-5">
              {/* Primary Verdict Banner */}
              <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-xs text-slate-500 font-mono">
                      <span>{batchCode}</span>
                      <span aria-hidden="true">·</span>
                      <span>{sampleName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{result.inferenceMs} ms</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      {!result.isProduce ? (
                        <ShieldAlert className="w-6 h-6 text-amber-700 shrink-0" />
                      ) : result.freshnessClass === 'Fresh' ? (
                        <CheckCircle2 className="w-6 h-6 text-green-700 shrink-0" />
                      ) : (
                        <XCircle className="w-6 h-6 text-red-700 shrink-0" />
                      )}
                      <h2 className="text-2xl font-semibold text-slate-900">
                        {result.isProduce
                          ? `${result.produceType} — ${result.freshnessClass}`
                          : `Non-Produce Detected (${result.detectedObject})`}
                      </h2>
                    </div>

                    <p className="text-xs text-slate-500 font-mono">
                      Taxonomy label: <span className="text-slate-800">{result.predictedLabel}</span>
                      <span className="mx-2">·</span>
                      Quality grade: <span className="text-slate-800">{result.qualityGrade}</span>
                    </p>
                  </div>

                  {/* Export & save action bar */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleExportPdf}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 transition-colors whitespace-nowrap"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      PDF Report
                    </button>
                    <button
                      type="button"
                      onClick={handleExportCsv}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" />
                      CSV
                    </button>
                    <button
                      type="button"
                      disabled={isSaving || savedFlag}
                      onClick={() => void handleManualSave()}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap ${
                        savedFlag
                          ? 'bg-green-50 border-green-200 text-green-800'
                          : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50'
                      }`}
                    >
                      {savedFlag ? (
                        <>
                          <BookmarkCheck className="w-3.5 h-3.5" />
                          Saved
                        </>
                      ) : (
                        <>
                          <BookmarkPlus className="w-3.5 h-3.5" />
                          {isSaving ? 'Saving...' : isSignedIn ? 'Save Record' : 'Sign in to Save'}
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Key numeric strip (flat hairline dividers, tabular nums) */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-slate-100">
                  <div>
                    <div className="text-xs text-slate-500">Confidence</div>
                    <div className="text-2xl font-mono font-semibold tabular-nums text-slate-900 mt-0.5">
                      {result.confidence.toFixed(1)}%
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Fresh Probability</div>
                    <div className="text-2xl font-mono font-semibold tabular-nums text-green-700 mt-0.5">
                      {result.freshProbability.toFixed(1)}%
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Rotten Probability</div>
                    <div className="text-2xl font-mono font-semibold tabular-nums text-red-700 mt-0.5">
                      {result.rottenProbability.toFixed(1)}%
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Estimated Shelf Life</div>
                    <div className="text-sm font-medium text-slate-900 mt-1.5 leading-snug">
                      {result.shelfLifeEstimate}
                    </div>
                  </div>
                </div>

                {/* Fresh vs Rotten probability distribution bar */}
                {result.isProduce && (
                  <div className="space-y-2 pt-1">
                    <div className="flex justify-between text-xs font-mono tabular-nums text-slate-600">
                      <span>Fresh {result.freshProbability.toFixed(1)}%</span>
                      <span>Rotten {result.rottenProbability.toFixed(1)}%</span>
                    </div>
                    <div className="h-2.5 w-full rounded-sm overflow-hidden flex bg-slate-100 border border-slate-200">
                      <div
                        className="bg-green-600 h-full transition-all duration-300"
                        style={{ width: `${result.freshProbability}%` }}
                      />
                      <div
                        className="bg-red-600 h-full transition-all duration-300"
                        style={{ width: `${result.rottenProbability}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Explanation & Top-4 candidate probabilities */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
                <div className="md:col-span-7 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      Visual Explanation
                    </h3>
                    <p className="text-sm text-slate-700 leading-relaxed mt-1.5">
                      {result.visualExplanation}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-slate-100">
                    <h3 className="text-sm font-semibold text-slate-900">
                      Cold-Chain Handling Recommendation
                    </h3>
                    <p className="text-sm text-slate-700 leading-relaxed mt-1.5">
                      {result.storageRecommendation}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-slate-100 text-xs text-slate-500">
                    <span className="font-medium text-slate-700">AI Governance Note:</span>{' '}
                    {result.aiGovernanceNote}
                  </div>
                </div>

                <div className="md:col-span-5 bg-white border border-slate-200 rounded-lg p-5 space-y-3">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Top-4 Class Probabilities
                  </h3>
                  <div className="space-y-3">
                    {result.topPredictions.map((pred) => (
                      <div key={pred.label} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-800 font-medium truncate pr-2">
                            {pred.displayName}
                          </span>
                          <span className="font-mono tabular-nums text-slate-600 shrink-0">
                            {pred.probability.toFixed(1)}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-100 rounded-sm overflow-hidden">
                          <div
                            className={`h-full ${
                              pred.label.startsWith('fresh_')
                                ? 'bg-green-600'
                                : pred.label.startsWith('rotten_')
                                  ? 'bg-red-600'
                                  : 'bg-teal-700'
                            }`}
                            style={{ width: `${Math.max(2, Math.min(100, pred.probability))}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Observed surface defects table */}
              {result.surfaceDefects.length > 0 && (
                <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                  <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-slate-900">
                      Observed Surface Indicators
                    </h3>
                    <span className="text-xs font-mono text-slate-500">
                      {result.surfaceDefects.length} logged
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                        <tr>
                          <th className="py-2.5 px-5 font-medium">Feature / Defect</th>
                          <th className="py-2.5 px-4 font-medium w-28">Severity</th>
                          <th className="py-2.5 px-5 font-medium">Description</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {result.surfaceDefects.map((defect, idx) => (
                          <tr key={`${defect.label}-${idx}`} className="hover:bg-slate-50/70">
                            <td className="py-2.5 px-5 font-medium text-slate-900 whitespace-nowrap">
                              {defect.label}
                            </td>
                            <td
                              className={`py-2.5 px-4 font-mono text-xs font-semibold uppercase ${
                                defect.severity === 'severe'
                                  ? 'text-red-700'
                                  : defect.severity === 'moderate'
                                    ? 'text-amber-700'
                                    : 'text-green-700'
                              }`}
                            >
                              {defect.severity}
                            </td>
                            <td className="py-2.5 px-5 text-slate-600">{defect.description}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Subtle download hint */}
              <div className="flex items-center justify-end gap-2 text-xs text-slate-500">
                <Download className="w-3.5 h-3.5" />
                <span>PDF report embeds both the original specimen and the live Grad-CAM overlay.</span>
              </div>
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}
