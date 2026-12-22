import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { Eye, Layers, ScanEye, SlidersHorizontal } from 'lucide-react';
import type {
  FreshnessClass,
  GradCamColormap,
  GradCamRegion,
  GradCamViewMode,
} from '../shared/types';

export interface GradCamViewerHandle {
  getCompositeDataUrl: () => string | null;
  getOriginalDataUrl: () => string | null;
  hasRenderedCanvas: () => boolean;
}

interface GradCamViewerProps {
  imageSrc: string;
  regions: GradCamRegion[];
  freshnessClass: FreshnessClass | null;
  isAnalyzing: boolean;
  isProduce?: boolean;
  onImageDimensions?: (width: number, height: number) => void;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function sampleStops(t: number, stops: [number, number, number][]): [number, number, number] {
  const x = clamp01(t) * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(x));
  const f = x - i;
  return [
    Math.round(lerp(stops[i][0], stops[i + 1][0], f)),
    Math.round(lerp(stops[i][1], stops[i + 1][1], f)),
    Math.round(lerp(stops[i][2], stops[i + 1][2], f)),
  ];
}

const COLORMAP_STOPS: Record<GradCamColormap, [number, number, number][]> = {
  turbo: [
    [48, 18, 59],
    [40, 120, 235],
    [28, 212, 165],
    [164, 238, 60],
    [253, 174, 42],
    [217, 50, 20],
  ],
  jet: [
    [0, 0, 131],
    [0, 60, 255],
    [0, 255, 255],
    [255, 255, 0],
    [255, 50, 0],
    [128, 0, 0],
  ],
  viridis: [
    [68, 1, 84],
    [59, 82, 139],
    [33, 145, 140],
    [94, 201, 98],
    [253, 231, 37],
  ],
  inferno: [
    [0, 0, 4],
    [87, 16, 110],
    [188, 55, 84],
    [249, 142, 9],
    [252, 255, 164],
  ],
};

function getColormapGradientCss(map: GradCamColormap): string {
  const colors = COLORMAP_STOPS[map].map(([r, g, b]) => `rgb(${r},${g},${b})`);
  return `linear-gradient(to right, ${colors.join(', ')})`;
}

export const GradCamViewer = forwardRef<GradCamViewerHandle, GradCamViewerProps>(
  ({ imageSrc, regions, freshnessClass, isAnalyzing, isProduce = true, onImageDimensions }, ref) => {
    const mainCanvasRef = useRef<HTMLCanvasElement | null>(null);
    const sideOrigCanvasRef = useRef<HTMLCanvasElement | null>(null);
    const sideHeatCanvasRef = useRef<HTMLCanvasElement | null>(null);
    const heatmapMatrixRef = useRef<{ width: number; height: number; values: Float32Array } | null>(null);
    const loadedImgRef = useRef<HTMLImageElement | null>(null);

    const [viewMode, setViewMode] = useState<GradCamViewMode>('overlay');
    const [colormap, setColormap] = useState<GradCamColormap>('turbo');
    const [opacity, setOpacity] = useState<number>(62);
    const [threshold, setThreshold] = useState<number>(18);
    const [showLabels, setShowLabels] = useState<boolean>(true);
    const [probe, setProbe] = useState<{ x: number; y: number; value: number } | null>(null);
    const [imgReady, setImgReady] = useState<boolean>(false);

    useEffect(() => {
      let active = true;
      setImgReady(false);
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (!active) return;
        loadedImgRef.current = img;
        onImageDimensions?.(img.naturalWidth, img.naturalHeight);
        setImgReady(true);
      };
      img.onerror = () => {
        if (!active) return;
        loadedImgRef.current = null;
        setImgReady(false);
      };
      img.src = imageSrc;
      return () => {
        active = false;
      };
    }, [imageSrc, onImageDimensions]);

    /**
     * Synthesizes a high-resolution spatial activation map by fusing normalized model
     * Grad-CAM focus regions with real pixel-level local color/texture salience so
     * heatmaps snap tightly to physical mold, brown rot lesions, and surface sheen.
     */
    const computeActivationField = useCallback(
      (img: HTMLImageElement, targetW: number, targetH: number): Float32Array => {
        const off = document.createElement('canvas');
        off.width = targetW;
        off.height = targetH;
        const ctx = off.getContext('2d');
        const values = new Float32Array(targetW * targetH);
        if (!ctx || !isProduce || regions.length === 0) return values;

        ctx.drawImage(img, 0, 0, targetW, targetH);
        let pixels: Uint8ClampedArray | null = null;
        try {
          pixels = ctx.getImageData(0, 0, targetW, targetH).data;
        } catch {
          pixels = null;
        }

        // Estimate background luminance from corners to suppress flat lab background
        let bgR = 235;
        let bgG = 238;
        let bgB = 242;
        if (pixels) {
          const sampleCoords = [
            [2, 2],
            [targetW - 3, 2],
            [2, targetH - 3],
            [targetW - 3, targetH - 3],
          ];
          bgR = 0;
          bgG = 0;
          bgB = 0;
          for (const [sx, sy] of sampleCoords) {
            const idx = (Math.max(0, sy) * targetW + Math.max(0, sx)) * 4;
            bgR += pixels[idx];
            bgG += pixels[idx + 1];
            bgB += pixels[idx + 2];
          }
          bgR /= 4;
          bgG /= 4;
          bgB /= 4;
        }

        let maxVal = 0;
        for (let y = 0; y < targetH; y++) {
          const ny = y / targetH;
          for (let x = 0; x < targetW; x++) {
            const nx = x / targetW;

            // Gaussian envelope from Grad-CAM attention centers
            let roiActivation = 0;
            for (const reg of regions) {
              const dx = (nx - reg.x) / Math.max(0.05, reg.rx);
              const dy = (ny - reg.y) / Math.max(0.05, reg.ry);
              const d2 = dx * dx + dy * dy;
              if (d2 < 6.0) {
                const g = Math.exp(-0.55 * d2) * reg.intensity;
                if (g > roiActivation) roiActivation = g;
                else roiActivation = Math.min(1, roiActivation + g * 0.28);
              }
            }

            if (roiActivation < 0.04) {
              values[y * targetW + x] = 0;
              continue;
            }

            let pixelWeight = 1.0;
            if (pixels) {
              const pIdx = (y * targetW + x) * 4;
              const r = pixels[pIdx];
              const g = pixels[pIdx + 1];
              const b = pixels[pIdx + 2];

              // Suppress uniform laboratory background matching the corners
              const bgDist = Math.hypot(r - bgR, g - bgG, b - bgB);
              const fgMask = clamp01((bgDist - 14) / 38);

              const maxC = Math.max(r, g, b);
              const minC = Math.min(r, g, b);
              const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
              const sat = maxC === 0 ? 0 : (maxC - minC) / maxC;

              if (freshnessClass === 'Rotten') {
                // Boost dark brown/black necrosis and fuzzy low-saturation gray/white mold spots
                const darkRot = clamp01(1 - lum * 1.45);
                const moldCue = clamp01((1 - sat * 2.2) * (lum > 0.35 && lum < 0.92 ? 0.9 : 0.2));
                pixelWeight = fgMask * (0.45 + 0.75 * Math.max(darkRot, moldCue));
              } else {
                // For Fresh specimens, emphasize glossy intact produce surface and vibrant pigment
                pixelWeight = fgMask * (0.55 + 0.45 * sat + 0.15 * lum);
              }
            }

            const combined = roiActivation * pixelWeight;
            values[y * targetW + x] = combined;
            if (combined > maxVal) maxVal = combined;
          }
        }

        if (maxVal > 0.001) {
          const inv = 1 / maxVal;
          for (let i = 0; i < values.length; i++) {
            values[i] = clamp01(values[i] * inv);
          }
        }
        return values;
      },
      [freshnessClass, isProduce, regions],
    );

    const drawToCanvas = useCallback(
      (
        canvas: HTMLCanvasElement,
        img: HTMLImageElement,
        mode: 'original' | 'overlay' | 'heatmap',
      ) => {
        const displayW = 640;
        const aspect = img.naturalHeight / Math.max(1, img.naturalWidth);
        const displayH = Math.round(clamp01(aspect / 1.4) * 520 + (1 - clamp01(aspect / 1.4)) * Math.min(540, Math.max(320, Math.round(displayW * aspect))));
        const finalH = Math.min(560, Math.max(320, displayH));

        canvas.width = displayW;
        canvas.height = finalH;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.clearRect(0, 0, displayW, finalH);

        // Fit image nicely with preserved aspect ratio (contain) on matte lab background
        ctx.fillStyle = '#F1F5F9';
        ctx.fillRect(0, 0, displayW, finalH);

        const scale = Math.min(displayW / img.naturalWidth, finalH / img.naturalHeight);
        const drawW = img.naturalWidth * scale;
        const drawH = img.naturalHeight * scale;
        const offsetX = (displayW - drawW) / 2;
        const offsetY = (finalH - drawH) / 2;

        if (mode === 'original') {
          ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
          return;
        }

        // Compute low-res activation grid (160px wide) for crisp smooth rendering
        const gridW = 160;
        const gridH = Math.max(80, Math.round((drawH / Math.max(1, drawW)) * gridW));
        const field = computeActivationField(img, gridW, gridH);
        heatmapMatrixRef.current = { width: gridW, height: gridH, values: field };

        const heatOff = document.createElement('canvas');
        heatOff.width = gridW;
        heatOff.height = gridH;
        const hCtx = heatOff.getContext('2d');
        if (hCtx) {
          const imgData = hCtx.createImageData(gridW, gridH);
          const thresh = threshold / 100;
          const stops = COLORMAP_STOPS[colormap];
          const alphaMax = mode === 'heatmap' ? 255 : Math.round((opacity / 100) * 235);

          for (let i = 0; i < field.length; i++) {
            const val = field[i];
            const idx = i * 4;
            if (mode === 'heatmap') {
              const [r, g, b] = sampleStops(val, stops);
              imgData.data[idx] = r;
              imgData.data[idx + 1] = g;
              imgData.data[idx + 2] = b;
              imgData.data[idx + 3] = 255;
            } else if (val >= thresh) {
              const norm = (val - thresh) / Math.max(0.05, 1 - thresh);
              const [r, g, b] = sampleStops(val, stops);
              imgData.data[idx] = r;
              imgData.data[idx + 1] = g;
              imgData.data[idx + 2] = b;
              imgData.data[idx + 3] = Math.round(alphaMax * Math.pow(norm, 0.72));
            } else {
              imgData.data[idx + 3] = 0;
            }
          }
          hCtx.putImageData(imgData, 0, 0);
        }

        if (mode === 'overlay') {
          ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
        }

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(heatOff, offsetX, offsetY, drawW, drawH);

        // Optional clean ROI focal callouts
        if (showLabels && isProduce && regions.length > 0 && mode === 'overlay') {
          ctx.font = '600 11px "IBM Plex Mono", monospace';
          regions.slice(0, 4).forEach((reg, idx) => {
            const cx = offsetX + reg.x * drawW;
            const cy = offsetY + reg.y * drawH;
            ctx.beginPath();
            ctx.arc(cx, cy, 4, 0, Math.PI * 2);
            ctx.fillStyle = '#FFFFFF';
            ctx.fill();
            ctx.lineWidth = 1.5;
            ctx.strokeStyle = '#0F172A';
            ctx.stroke();

            const tag = `${idx + 1}. ${reg.label}`;
            const metrics = ctx.measureText(tag);
            const padX = 6;
            const boxW = metrics.width + padX * 2;
            const boxH = 19;
            let bx = cx + 8;
            let by = cy - boxH / 2;
            if (bx + boxW > displayW - 8) bx = cx - boxW - 8;
            if (by < 8) by = 8;
            if (by + boxH > finalH - 8) by = finalH - boxH - 8;

            ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
            ctx.beginPath();
            ctx.roundRect(bx, by, boxW, boxH, 3);
            ctx.fill();
            ctx.fillStyle = '#F8FAFC';
            ctx.fillText(tag, bx + padX, by + 13);
          });
        }
      },
      [colormap, computeActivationField, isProduce, opacity, regions, showLabels, threshold],
    );

    useEffect(() => {
      const img = loadedImgRef.current;
      if (!imgReady || !img) return;
      if (viewMode === 'side-by-side') {
        if (sideOrigCanvasRef.current) drawToCanvas(sideOrigCanvasRef.current, img, 'original');
        if (sideHeatCanvasRef.current) drawToCanvas(sideHeatCanvasRef.current, img, 'overlay');
      } else if (mainCanvasRef.current) {
        const mode =
          regions.length === 0 || !isProduce
            ? 'original'
            : viewMode === 'original'
              ? 'original'
              : viewMode === 'heatmap'
                ? 'heatmap'
                : 'overlay';
        drawToCanvas(mainCanvasRef.current, img, mode);
      }
    }, [drawToCanvas, imgReady, isProduce, regions.length, viewMode]);

    useImperativeHandle(ref, () => ({
      getCompositeDataUrl: () => {
        const img = loadedImgRef.current;
        if (!img) return null;
        const temp = document.createElement('canvas');
        drawToCanvas(temp, img, regions.length > 0 && isProduce ? 'overlay' : 'original');
        return temp.toDataURL('image/png');
      },
      getOriginalDataUrl: () => {
        const img = loadedImgRef.current;
        if (!img) return null;
        const temp = document.createElement('canvas');
        drawToCanvas(temp, img, 'original');
        return temp.toDataURL('image/jpeg', 0.86);
      },
      hasRenderedCanvas: () => Boolean(loadedImgRef.current && imgReady),
    }));

    const handleCanvasMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const nx = clamp01((e.clientX - rect.left) / Math.max(1, rect.width));
      const ny = clamp01((e.clientY - rect.top) / Math.max(1, rect.height));
      const mat = heatmapMatrixRef.current;
      let val = 0;
      if (mat && regions.length > 0 && isProduce) {
        const ix = Math.min(mat.width - 1, Math.floor(nx * mat.width));
        const iy = Math.min(mat.height - 1, Math.floor(ny * mat.height));
        val = mat.values[iy * mat.width + ix] ?? 0;
      }
      setProbe({ x: nx, y: ny, value: val });
    };

    const hasHeatmap = isProduce && regions.length > 0;

    return (
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {/* Compact toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-b border-slate-200 bg-slate-50/70">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <ScanEye className="w-4 h-4 text-teal-700 shrink-0" />
            <span>Grad-CAM Explainability Viewer</span>
            {hasHeatmap && (
              <span className="text-slate-400 font-normal hidden sm:inline">
                · {regions.length} activation {regions.length === 1 ? 'region' : 'regions'}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 bg-slate-200/70 p-0.5 rounded-md">
            {(
              [
                { id: 'overlay', label: 'Overlay' },
                { id: 'side-by-side', label: 'Compare' },
                { id: 'heatmap', label: 'Heatmap' },
                { id: 'original', label: 'Original' },
              ] as const
            ).map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => setViewMode(mode.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                  viewMode === mode.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>
        </div>

        {/* Canvas viewport */}
        <div className="relative bg-[#F1F5F9]">
          {viewMode === 'side-by-side' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
              <div className="relative">
                <canvas
                  ref={sideOrigCanvasRef}
                  className="w-full h-auto block"
                />
                <div className="absolute top-2.5 left-2.5 bg-slate-900/75 text-white text-[11px] font-mono px-2 py-0.5 rounded">
                  Original Input
                </div>
              </div>
              <div className="relative">
                <canvas
                  ref={sideHeatCanvasRef}
                  onMouseMove={handleCanvasMove}
                  onMouseLeave={() => setProbe(null)}
                  className="w-full h-auto block gradcam-canvas"
                />
                <div className="absolute top-2.5 left-2.5 bg-slate-900/75 text-white text-[11px] font-mono px-2 py-0.5 rounded">
                  Grad-CAM ({colormap})
                </div>
              </div>
            </div>
          ) : (
            <div className="relative">
              <canvas
                ref={mainCanvasRef}
                onMouseMove={handleCanvasMove}
                onMouseLeave={() => setProbe(null)}
                className="w-full max-h-[460px] object-contain mx-auto block gradcam-canvas"
              />
              {!imgReady && (
                <div className="h-[340px] flex items-center justify-center text-sm text-slate-500">
                  Loading specimen preview...
                </div>
              )}
            </div>
          )}

          {isAnalyzing && (
            <div className="absolute inset-0 bg-slate-950/35 backdrop-blur-[1px] flex flex-col items-center justify-center text-white gap-2">
              <div className="w-8 h-8 border-2 border-white/40 border-t-white rounded-full animate-spin" />
              <p className="text-sm font-medium">Analyzing specimen &amp; computing Grad-CAM...</p>
            </div>
          )}

          {probe && hasHeatmap && !isAnalyzing && (
            <div className="absolute bottom-2.5 right-2.5 bg-slate-900/85 text-slate-100 font-mono text-[11px] tabular-nums px-2.5 py-1 rounded flex items-center gap-3">
              <span>x:{probe.x.toFixed(2)} y:{probe.y.toFixed(2)}</span>
              <span className="text-teal-300">act:{probe.value.toFixed(2)}</span>
            </div>
          )}
        </div>

        {/* Scientific calibration controls */}
        <div className="px-4 py-3 border-t border-slate-200 bg-white flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-5">
            <label className="flex items-center gap-2 text-xs text-slate-600">
              <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400" />
              <span className="whitespace-nowrap">Opacity</span>
              <input
                type="range"
                min={15}
                max={95}
                value={opacity}
                onChange={(e) => setOpacity(Number(e.target.value))}
                disabled={!hasHeatmap}
                className="w-20 accent-teal-700 disabled:opacity-40"
              />
              <span className="font-mono tabular-nums w-8 text-right text-slate-900">{opacity}%</span>
            </label>

            <label className="flex items-center gap-2 text-xs text-slate-600">
              <Layers className="w-3.5 h-3.5 text-slate-400" />
              <span className="whitespace-nowrap">Threshold</span>
              <input
                type="range"
                min={0}
                max={75}
                value={threshold}
                onChange={(e) => setThreshold(Number(e.target.value))}
                disabled={!hasHeatmap}
                className="w-20 accent-teal-700 disabled:opacity-40"
              />
              <span className="font-mono tabular-nums w-8 text-right text-slate-900">{(threshold / 100).toFixed(2)}</span>
            </label>

            <label className="flex items-center gap-2 text-xs text-slate-600">
              <span>Scale</span>
              <select
                value={colormap}
                onChange={(e) => setColormap(e.target.value as GradCamColormap)}
                disabled={!hasHeatmap}
                className="text-xs border border-slate-200 rounded px-2 py-1 bg-white text-slate-900 font-medium disabled:opacity-40"
              >
                <option value="turbo">Turbo</option>
                <option value="jet">Jet</option>
                <option value="viridis">Viridis</option>
                <option value="inferno">Inferno</option>
              </select>
            </label>

            <button
              type="button"
              onClick={() => setShowLabels((v) => !v)}
              disabled={!hasHeatmap}
              className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded border transition-colors whitespace-nowrap disabled:opacity-40 ${
                showLabels
                  ? 'border-teal-200 bg-teal-50 text-teal-800'
                  : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              ROI Labels
            </button>
          </div>

          {/* Continuous scientific color legend */}
          <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums text-slate-500">
            <span>0.00</span>
            <div
              className="w-24 h-2.5 rounded-sm border border-slate-200"
              style={{ background: getColormapGradientCss(colormap) }}
            />
            <span>1.00</span>
          </div>
        </div>
      </div>
    );
  },
);

GradCamViewer.displayName = 'GradCamViewer';
