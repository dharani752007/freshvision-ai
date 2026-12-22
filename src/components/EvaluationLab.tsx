import { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowUpDown, Check, Copy } from 'lucide-react';
import {
  buildConfusionMatrix20,
  CURRICULUM_CODE_SNIPPETS,
  PRODUCE_TAXONOMY,
  TRAINING_HISTORY,
} from '../shared/curriculumData';

export function EvaluationLab() {
  const [sortBy, setSortBy] = useState<'id' | 'precision' | 'recall' | 'f1'>('id');
  const [sortAsc, setSortAsc] = useState(true);
  const [hoveredCell, setHoveredCell] = useState<{
    trueLabel: string;
    predLabel: string;
    count: number;
    pct: number;
  } | null>(null);
  const [copiedVertex, setCopiedVertex] = useState(false);

  const confusionMatrix = useMemo(() => buildConfusionMatrix20(), []);

  const macro = useMemo(() => {
    const n = PRODUCE_TAXONOMY.length;
    const avgP = PRODUCE_TAXONOMY.reduce((a, c) => a + c.precision, 0) / n;
    const avgR = PRODUCE_TAXONOMY.reduce((a, c) => a + c.recall, 0) / n;
    const avgF1 = PRODUCE_TAXONOMY.reduce((a, c) => a + c.f1, 0) / n;
    const totalTest = PRODUCE_TAXONOMY.reduce((a, c) => a + c.testCount, 0);
    return { avgP, avgR, avgF1, totalTest };
  }, []);

  const sortedRows = useMemo(() => {
    const copy = [...PRODUCE_TAXONOMY];
    copy.sort((a, b) => {
      const diff = a[sortBy] - b[sortBy];
      return sortAsc ? diff : -diff;
    });
    return copy;
  }, [sortBy, sortAsc]);

  const toggleSort = (col: 'id' | 'precision' | 'recall' | 'f1') => {
    if (sortBy === col) setSortAsc((v) => !v);
    else {
      setSortBy(col);
      setSortAsc(col === 'id');
    }
  };

  const handleCopyVertex = () => {
    void navigator.clipboard.writeText(CURRICULUM_CODE_SNIPPETS.vertexAiConfig);
    setCopiedVertex(true);
    setTimeout(() => setCopiedVertex(false), 1600);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            03. Two-Stage Training &amp; Evaluation
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            Course reference benchmark for EfficientNet-B0 trained in two stages (frozen head epochs
            1–10, fine-tuned top 30 layers epochs 11–22) on {macro.totalTest.toLocaleString()} unseen test images.
          </p>
        </div>
        <div className="text-xs font-mono text-slate-500 shrink-0">
          Reference Benchmark · NVIDIA T4 (Vertex AI)
        </div>
      </div>

      {/* Macro KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 bg-white border border-slate-200 rounded-lg p-5">
        <div>
          <div className="text-xs text-slate-500">Top-1 Validation Accuracy</div>
          <div className="text-2xl font-mono font-semibold tabular-nums text-slate-900 mt-0.5">
            96.2%
          </div>
          <div className="text-xs text-green-700 font-mono mt-0.5">+4.3% after Stage 2</div>
        </div>
        <div className="lg:border-l lg:border-slate-100 lg:pl-5">
          <div className="text-xs text-slate-500">Macro Precision</div>
          <div className="text-2xl font-mono font-semibold tabular-nums text-slate-900 mt-0.5">
            {macro.avgP.toFixed(1)}%
          </div>
          <div className="text-xs text-slate-500 mt-0.5">20-class unweighted mean</div>
        </div>
        <div className="lg:border-l lg:border-slate-100 lg:pl-5">
          <div className="text-xs text-slate-500">Macro Recall</div>
          <div className="text-2xl font-mono font-semibold tabular-nums text-slate-900 mt-0.5">
            {macro.avgR.toFixed(1)}%
          </div>
          <div className="text-xs text-slate-500 mt-0.5">Unseen test split sensitivity</div>
        </div>
        <div className="lg:border-l lg:border-slate-100 lg:pl-5">
          <div className="text-xs text-slate-500">Macro F1-Score</div>
          <div className="text-2xl font-mono font-semibold tabular-nums text-teal-800 mt-0.5">
            {macro.avgF1.toFixed(1)}%
          </div>
          <div className="text-xs text-slate-500 mt-0.5">Harmonic precision/recall mean</div>
        </div>
      </div>

      {/* Dual training curves */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-900">
              Accuracy Curve (Stage 1 → Stage 2 Fine-Tuning)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Unfreezing top 30 layers at Epoch 11 drops error rate from 8.1% to 3.8%
            </p>
          </div>
          <div className="h-[270px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={TRAINING_HISTORY} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis
                  dataKey="epoch"
                  tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'IBM Plex Mono' }}
                />
                <YAxis
                  domain={[55, 100]}
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'IBM Plex Mono' }}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '6px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                    fontFamily: 'IBM Plex Mono',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <ReferenceLine
                  x={10.5}
                  stroke="#0F766E"
                  strokeDasharray="4 4"
                  label={{ value: 'Unfreeze Top 30', position: 'insideTopRight', fill: '#0F766E', fontSize: 10 }}
                />
                <Line
                  type="monotone"
                  dataKey="trainAcc"
                  name="Train Accuracy"
                  stroke="#0F172A"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="valAcc"
                  name="Val Accuracy"
                  stroke="#0F766E"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-900">
              Categorical Cross-Entropy Loss (Label Smoothing 0.05)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Cosine/plateau LR decay from 1e-3 down to 5e-6 stabilizes convergence
            </p>
          </div>
          <div className="h-[270px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={TRAINING_HISTORY} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis
                  dataKey="epoch"
                  tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'IBM Plex Mono' }}
                />
                <YAxis
                  domain={[0, 1.6]}
                  tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'IBM Plex Mono' }}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '6px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                    fontFamily: 'IBM Plex Mono',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <ReferenceLine
                  x={10.5}
                  stroke="#0F766E"
                  strokeDasharray="4 4"
                  label={{ value: 'Stage 2', position: 'insideTopRight', fill: '#0F766E', fontSize: 10 }}
                />
                <Line
                  type="monotone"
                  dataKey="trainLoss"
                  name="Train Loss"
                  stroke="#475569"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="valLoss"
                  name="Val Loss"
                  stroke="#B91C1C"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Interactive 20×20 Confusion Matrix */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              20×20 Test Set Confusion Matrix
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Hover any cell to inspect true vs. predicted class count. Most misclassifications occur between Fresh/Rotten pairs of the same produce type.
            </p>
          </div>
          <div className="text-xs font-mono tabular-nums text-slate-700 bg-slate-50 border border-slate-200 rounded px-3 py-1.5 min-w-[260px] text-center">
            {hoveredCell ? (
              <span>
                True: <strong>{hoveredCell.trueLabel}</strong> → Pred:{' '}
                <strong>{hoveredCell.predLabel}</strong> · {hoveredCell.count} ({hoveredCell.pct.toFixed(1)}%)
              </span>
            ) : (
              <span className="text-slate-400">Hover matrix cell to inspect</span>
            )}
          </div>
        </div>

        <div className="overflow-x-auto pb-2">
          <div className="inline-grid gap-[2px]" style={{ gridTemplateColumns: '124px repeat(20, 26px)' }}>
            {/* Top header row */}
            <div />
            {PRODUCE_TAXONOMY.map((cls) => (
              <div
                key={`h-${cls.id}`}
                className="h-16 flex items-end justify-center pb-1"
                title={`Predicted: ${cls.label}`}
              >
                <span className="text-[9px] font-mono text-slate-500 -rotate-45 origin-bottom-left whitespace-nowrap translate-x-2">
                  {cls.label.replace('fresh_', 'F:').replace('rotten_', 'R:')}
                </span>
              </div>
            ))}

            {/* Matrix rows */}
            {PRODUCE_TAXONOMY.map((rowCls, rIdx) => (
              <div key={`row-${rowCls.id}`} className="contents">
                <div className="text-[10px] font-mono text-slate-600 pr-2 flex items-center justify-end whitespace-nowrap">
                  {rowCls.label.replace('fresh_', 'F: ').replace('rotten_', 'R: ')}
                </div>
                {confusionMatrix[rIdx].map((val, cIdx) => {
                  const pct = (val / rowCls.testCount) * 100;
                  const isDiag = rIdx === cIdx;
                  let bg = '#F8FAFC';
                  let ink = '#94A3B8';
                  if (isDiag) {
                    bg = pct > 96 ? '#0F766E' : '#14B8A6';
                    ink = '#FFFFFF';
                  } else if (val > 0) {
                    bg = val >= 4 ? '#DC2626' : val >= 2 ? '#FCA5A5' : '#FEE2E2';
                    ink = val >= 4 ? '#FFFFFF' : '#7F1D1D';
                  }
                  return (
                    <div
                      key={`${rIdx}-${cIdx}`}
                      onMouseEnter={() =>
                        setHoveredCell({
                          trueLabel: rowCls.label,
                          predLabel: PRODUCE_TAXONOMY[cIdx].label,
                          count: val,
                          pct,
                        })
                      }
                      onMouseLeave={() => setHoveredCell(null)}
                      style={{ backgroundColor: bg, color: ink }}
                      className="w-[26px] h-[24px] flex items-center justify-center text-[9px] font-mono tabular-nums rounded-[2px] cursor-crosshair transition-transform hover:scale-110"
                    >
                      {val > 0 ? val : ''}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Sortable Per-Class Metrics Table */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">
            Per-Class Classification Report
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-5 font-medium">
                  <button type="button" onClick={() => toggleSort('id')} className="inline-flex items-center gap-1 hover:text-slate-900">
                    Class Label <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-2.5 px-4 font-medium">Condition</th>
                <th className="py-2.5 px-4 font-medium text-right">Support</th>
                <th className="py-2.5 px-4 font-medium text-right">
                  <button type="button" onClick={() => toggleSort('precision')} className="inline-flex items-center gap-1 hover:text-slate-900">
                    Precision <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-2.5 px-4 font-medium text-right">
                  <button type="button" onClick={() => toggleSort('recall')} className="inline-flex items-center gap-1 hover:text-slate-900">
                    Recall <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-2.5 px-5 font-medium text-right">
                  <button type="button" onClick={() => toggleSort('f1')} className="inline-flex items-center gap-1 hover:text-slate-900">
                    F1-Score <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sortedRows.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/70">
                  <td className="py-2 px-5 font-mono text-xs text-slate-900">{row.label}</td>
                  <td
                    className={`py-2 px-4 text-xs font-semibold ${
                      row.condition === 'Fresh' ? 'text-green-700' : 'text-red-700'
                    }`}
                  >
                    {row.condition}
                  </td>
                  <td className="py-2 px-4 font-mono text-xs tabular-nums text-right text-slate-600">
                    {row.testCount}
                  </td>
                  <td className="py-2 px-4 font-mono text-xs tabular-nums text-right text-slate-800">
                    {row.precision.toFixed(1)}%
                  </td>
                  <td className="py-2 px-4 font-mono text-xs tabular-nums text-right text-slate-800">
                    {row.recall.toFixed(1)}%
                  </td>
                  <td className="py-2 px-5 font-mono text-xs tabular-nums text-right font-semibold text-teal-800">
                    {row.f1.toFixed(1)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Vertex AI / GCP Job Config */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
          <h2 className="text-sm font-semibold text-slate-900">
            Vertex AI Custom Training Configuration (GCP)
          </h2>
          <button
            type="button"
            onClick={handleCopyVertex}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded"
          >
            {copiedVertex ? <Check className="w-3.5 h-3.5 text-green-700" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedVertex ? 'Copied' : 'Copy'}
          </button>
        </div>
        <pre className="p-5 overflow-x-auto text-xs leading-relaxed font-mono bg-[#0F172A] text-slate-100">
          <code>{CURRICULUM_CODE_SNIPPETS.vertexAiConfig}</code>
        </pre>
      </section>
    </div>
  );
}
