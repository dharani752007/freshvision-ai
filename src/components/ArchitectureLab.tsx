import { useMemo, useState } from 'react';
import { Check, Copy, RotateCcw, Search } from 'lucide-react';
import {
  CURRICULUM_CODE_SNIPPETS,
  EFFICIENTNET_B0_LAYERS,
  PRODUCE_TAXONOMY,
} from '../shared/curriculumData';
import { LAB_SAMPLES } from '../shared/sampleAssets';

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    void navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };
  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded transition-colors whitespace-nowrap"
    >
      {copied ? <Check className="w-3.5 h-3.5 text-green-700" /> : <Copy className="w-3.5 h-3.5" />}
      {copied ? 'Copied' : 'Copy'}
    </button>
  );
}

export function ArchitectureLab() {
  const [conditionFilter, setConditionFilter] = useState<'all' | 'Fresh' | 'Rotten'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [codeTab, setCodeTab] = useState<'preprocessing' | 'transferLearning' | 'gradCam'>('transferLearning');

  // Interactive preprocessing / augmentation simulator state (Objective 2)
  const [augFlipH, setAugFlipH] = useState(false);
  const [augRotate, setAugRotate] = useState(0);
  const [augZoom, setAugZoom] = useState(1);
  const [augBrightness, setAugBrightness] = useState(100);
  const [augContrast, setAugContrast] = useState(100);
  const [augSampleIdx, setAugSampleIdx] = useState(0);

  const filteredTaxonomy = useMemo(() => {
    return PRODUCE_TAXONOMY.filter((item) => {
      const matchCond = conditionFilter === 'all' || item.condition === conditionFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchQuery =
        !q ||
        item.produceType.toLowerCase().includes(q) ||
        item.label.toLowerCase().includes(q) ||
        item.primaryCue.toLowerCase().includes(q);
      return matchCond && matchQuery;
    });
  }, [conditionFilter, searchQuery]);

  const totals = useMemo(() => {
    return PRODUCE_TAXONOMY.reduce(
      (acc, cls) => ({
        train: acc.train + cls.trainCount,
        val: acc.val + cls.valCount,
        test: acc.test + cls.testCount,
      }),
      { train: 0, val: 0, test: 0 },
    );
  }, []);

  const resetAug = () => {
    setAugFlipH(false);
    setAugRotate(0);
    setAugZoom(1);
    setAugBrightness(100);
    setAugContrast(100);
  };

  const activeSample = LAB_SAMPLES[augSampleIdx] || LAB_SAMPLES[0];

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            01 &amp; 02. Architecture, Dataset &amp; Preprocessing
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            Explore the 20-class produce taxonomy, test real-time image augmentation parameters, and
            inspect the ImageNet-pretrained EfficientNet-B0 transfer learning stack.
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs text-slate-500 font-mono tabular-nums shrink-0">
          <span>{(totals.train + totals.val + totals.test).toLocaleString()} total images</span>
          <span aria-hidden="true">·</span>
          <span>5.3M params</span>
        </div>
      </div>

      {/* Dataset split overview strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 bg-white border border-slate-200 rounded-lg p-5">
        <div>
          <div className="text-xs text-slate-500">Taxonomy Classes</div>
          <div className="text-2xl font-mono font-semibold tabular-nums text-slate-900 mt-0.5">20</div>
          <div className="text-xs text-slate-500 mt-0.5">10 produce types × Fresh/Rotten</div>
        </div>
        <div className="lg:border-l lg:border-slate-100 lg:pl-5">
          <div className="text-xs text-slate-500">Training Split (70%)</div>
          <div className="text-2xl font-mono font-semibold tabular-nums text-slate-900 mt-0.5">
            {totals.train.toLocaleString()}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">Augmented on the fly</div>
        </div>
        <div className="lg:border-l lg:border-slate-100 lg:pl-5">
          <div className="text-xs text-slate-500">Validation Split (15%)</div>
          <div className="text-2xl font-mono font-semibold tabular-nums text-slate-900 mt-0.5">
            {totals.val.toLocaleString()}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">Used for early stopping</div>
        </div>
        <div className="lg:border-l lg:border-slate-100 lg:pl-5">
          <div className="text-xs text-slate-500">Unseen Test Split (15%)</div>
          <div className="text-2xl font-mono font-semibold tabular-nums text-slate-900 mt-0.5">
            {totals.test.toLocaleString()}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">Held-out benchmark evaluation</div>
        </div>
      </div>

      {/* Interactive Image Augmentation Lab */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                Augmentation &amp; Tensor Simulator
              </h2>
              <button
                type="button"
                onClick={resetAug}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {LAB_SAMPLES.slice(0, 4).map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setAugSampleIdx(idx)}
                  className={`px-2.5 py-1 text-xs font-medium rounded border transition-colors ${
                    augSampleIdx === idx
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-600 border-slate-200 hover:text-slate-900'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <div className="space-y-3 pt-1">
              <label className="flex items-center justify-between text-xs">
                <span className="text-slate-600">RandomFlip (Horizontal)</span>
                <input
                  type="checkbox"
                  checked={augFlipH}
                  onChange={(e) => setAugFlipH(e.target.checked)}
                  className="accent-teal-700 w-4 h-4"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-600">RandomRotation</span>
                  <span className="font-mono tabular-nums text-slate-900">{augRotate}°</span>
                </div>
                <input
                  type="range"
                  min={-45}
                  max={45}
                  value={augRotate}
                  onChange={(e) => setAugRotate(Number(e.target.value))}
                  className="w-full accent-teal-700"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-600">RandomZoom</span>
                  <span className="font-mono tabular-nums text-slate-900">{augZoom.toFixed(2)}×</span>
                </div>
                <input
                  type="range"
                  min={0.85}
                  max={1.35}
                  step={0.05}
                  value={augZoom}
                  onChange={(e) => setAugZoom(Number(e.target.value))}
                  className="w-full accent-teal-700"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-600">RandomBrightness</span>
                  <span className="font-mono tabular-nums text-slate-900">{augBrightness}%</span>
                </div>
                <input
                  type="range"
                  min={65}
                  max={135}
                  value={augBrightness}
                  onChange={(e) => setAugBrightness(Number(e.target.value))}
                  className="w-full accent-teal-700"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-600">RandomContrast</span>
                  <span className="font-mono tabular-nums text-slate-900">{augContrast}%</span>
                </div>
                <input
                  type="range"
                  min={65}
                  max={140}
                  value={augContrast}
                  onChange={(e) => setAugContrast(Number(e.target.value))}
                  className="w-full accent-teal-700"
                />
              </label>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 text-xs font-mono text-slate-600 space-y-1">
            <div>Tensor shape: <span className="text-slate-900">(32, 224, 224, 3) float32</span></div>
            <div>Pixel range: <span className="text-slate-900">[0.0, 255.0] (internal Rescaling layer)</span></div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
          <div className="space-y-2">
            <div className="text-xs font-mono text-slate-500">Original Specimen (Raw RGB)</div>
            <div className="aspect-square bg-slate-100 rounded-md overflow-hidden border border-slate-200">
              <img
                src={activeSample.imageUrl}
                alt={activeSample.label}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
          <div className="space-y-2">
            <div className="text-xs font-mono text-teal-800">Augmented Output (224×224 Input)</div>
            <div className="aspect-square bg-slate-100 rounded-md overflow-hidden border border-teal-200">
              <img
                src={activeSample.imageUrl}
                alt={`Augmented ${activeSample.label}`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover transition-transform duration-150"
                style={{
                  transform: `scaleX(${augFlipH ? -1 : 1}) scale(${augZoom}) rotate(${augRotate}deg)`,
                  filter: `brightness(${augBrightness}%) contrast(${augContrast}%)`,
                }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* EfficientNet-B0 Layer Architecture Table */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              EfficientNet-B0 Transfer Learning Architecture
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              ImageNet-pretrained backbone with frozen Stage 1 feature extraction and custom 20-class softmax head
            </p>
          </div>
          <span className="text-xs font-mono text-teal-800">Grad-CAM Hook: top_activation (7×7×1280)</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-5 font-medium">Layer / Stage</th>
                <th className="py-2.5 px-4 font-medium">Block</th>
                <th className="py-2.5 px-4 font-medium">Output Tensor</th>
                <th className="py-2.5 px-4 font-medium text-right">Parameters</th>
                <th className="py-2.5 px-5 font-medium">Design Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {EFFICIENTNET_B0_LAYERS.map((layer) => {
                const isHook = layer.block.includes('Target Layer');
                return (
                  <tr
                    key={layer.name}
                    className={isHook ? 'bg-teal-50/50' : 'hover:bg-slate-50/70'}
                  >
                    <td className="py-2.5 px-5 font-medium text-slate-900 whitespace-nowrap">
                      {layer.name}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                      {layer.block}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-xs tabular-nums text-slate-800 whitespace-nowrap">
                      {layer.outputShape}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-xs tabular-nums text-right text-slate-700 whitespace-nowrap">
                      {layer.params}
                    </td>
                    <td className="py-2.5 px-5 text-xs text-slate-600">{layer.role}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Implementation Code Reference */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70">
          <div className="flex items-center gap-1 bg-slate-200/70 p-0.5 rounded-md">
            {(
              [
                { id: 'preprocessing', label: 'Preprocessing' },
                { id: 'transferLearning', label: 'EfficientNet-B0 Head' },
                { id: 'gradCam', label: 'Grad-CAM (Keras)' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCodeTab(tab.id)}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  codeTab === tab.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <CopyButton text={CURRICULUM_CODE_SNIPPETS[codeTab]} />
        </div>
        <pre className="p-5 overflow-x-auto text-xs leading-relaxed font-mono bg-[#0F172A] text-slate-100">
          <code>{CURRICULUM_CODE_SNIPPETS[codeTab]}</code>
        </pre>
      </section>

      {/* 20-Class Produce Dataset Explorer */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-slate-900">20-Class Produce Taxonomy</h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search produce or cue..."
                className="pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-md w-48 focus:border-teal-700 focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-0.5 bg-slate-100 p-0.5 rounded-md">
              {(['all', 'Fresh', 'Rotten'] as const).map((cond) => (
                <button
                  key={cond}
                  type="button"
                  onClick={() => setConditionFilter(cond)}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors ${
                    conditionFilter === cond
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {cond === 'all' ? 'All' : cond}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-5 font-medium">ID</th>
                <th className="py-2.5 px-4 font-medium">Class Label</th>
                <th className="py-2.5 px-4 font-medium">Condition</th>
                <th className="py-2.5 px-4 font-medium text-right">Train</th>
                <th className="py-2.5 px-4 font-medium text-right">Val</th>
                <th className="py-2.5 px-4 font-medium text-right">Test</th>
                <th className="py-2.5 px-5 font-medium">Primary Visual Indicator</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTaxonomy.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/70">
                  <td className="py-2 px-5 font-mono text-xs tabular-nums text-slate-400">
                    {String(row.id).padStart(2, '0')}
                  </td>
                  <td className="py-2 px-4 font-mono text-xs text-slate-900 whitespace-nowrap">
                    {row.label}
                  </td>
                  <td
                    className={`py-2 px-4 text-xs font-semibold whitespace-nowrap ${
                      row.condition === 'Fresh' ? 'text-green-700' : 'text-red-700'
                    }`}
                  >
                    {row.condition}
                  </td>
                  <td className="py-2 px-4 font-mono text-xs tabular-nums text-right text-slate-700">
                    {row.trainCount}
                  </td>
                  <td className="py-2 px-4 font-mono text-xs tabular-nums text-right text-slate-700">
                    {row.valCount}
                  </td>
                  <td className="py-2 px-4 font-mono text-xs tabular-nums text-right text-slate-700">
                    {row.testCount}
                  </td>
                  <td className="py-2 px-5 text-xs text-slate-600">{row.primaryCue}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
