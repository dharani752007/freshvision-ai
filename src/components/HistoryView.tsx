import { useMemo, useState } from 'react';
import {
  FileSpreadsheet,
  FileText,
  LogIn,
  Search,
  Trash2,
} from 'lucide-react';
import { downloadBatchCsv, downloadBatchPdf } from '../lib/reportExports';
import type { InspectionRecord } from '../shared/types';

interface HistoryViewProps {
  records: InspectionRecord[];
  isLoading: boolean;
  isSignedIn: boolean;
  inspectorName: string;
  onSignIn: () => void;
  onDeleteRecord: (id: string) => Promise<void>;
  onGoToInspect: () => void;
}

export function HistoryView({
  records,
  isLoading,
  isSignedIn,
  inspectorName,
  onSignIn,
  onDeleteRecord,
  onGoToInspect,
}: HistoryViewProps) {
  const [query, setQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'Fresh' | 'Rotten'>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return records.filter((r) => {
      const matchStatus = filterStatus === 'all' || r.freshnessClass === filterStatus;
      const q = query.trim().toLowerCase();
      const matchQuery =
        !q ||
        r.produceType.toLowerCase().includes(q) ||
        r.sampleName.toLowerCase().includes(q) ||
        r.batchCode.toLowerCase().includes(q) ||
        r.predictedLabel.toLowerCase().includes(q);
      return matchStatus && matchQuery;
    });
  }, [records, filterStatus, query]);

  const stats = useMemo(() => {
    const total = records.length;
    const fresh = records.filter((r) => r.freshnessClass === 'Fresh').length;
    const rotten = records.filter((r) => r.freshnessClass === 'Rotten').length;
    const avgConf =
      total > 0 ? records.reduce((acc, r) => acc + r.confidence, 0) / total : 0;
    return { total, fresh, rotten, avgConf };
  }, [records]);

  const handleConfirmDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await onDeleteRecord(id);
    } finally {
      setDeletingId(null);
      setConfirmDeleteId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Inspection Records &amp; Audit Reports
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {isSignedIn
              ? 'Persistent cloud-synced quality log across sessions for inventory tracking and reporting.'
              : 'Showing temporary session records. Sign in with Google to save and sync inspection history permanently.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={() => downloadBatchPdf(filtered, inspectorName)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 disabled:opacity-40 whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5" />
            Export Batch PDF
          </button>
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={() => downloadBatchCsv(filtered)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-md hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Export Batch CSV
          </button>
        </div>
      </div>

      {!isSignedIn && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 bg-white border border-slate-200 rounded-lg">
          <div className="text-sm text-slate-700">
            Sign in with Google to store inspection logs in your private cloud database and access them from any device.
          </div>
          <button
            type="button"
            onClick={onSignIn}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-teal-700 rounded-md hover:bg-teal-800 whitespace-nowrap shrink-0"
          >
            <LogIn className="w-3.5 h-3.5" />
            Sign in with Google
          </button>
        </div>
      )}

      {/* Compact summary metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 bg-white border border-slate-200 rounded-lg p-5">
        <div>
          <div className="text-xs text-slate-500">Total Logged</div>
          <div className="text-2xl font-mono font-semibold tabular-nums text-slate-900 mt-0.5">
            {stats.total}
          </div>
        </div>
        <div className="lg:border-l lg:border-slate-100 lg:pl-5">
          <div className="text-xs text-slate-500">Classified Fresh</div>
          <div className="text-2xl font-mono font-semibold tabular-nums text-green-700 mt-0.5">
            {stats.fresh}
          </div>
        </div>
        <div className="lg:border-l lg:border-slate-100 lg:pl-5">
          <div className="text-xs text-slate-500">Classified Rotten</div>
          <div className="text-2xl font-mono font-semibold tabular-nums text-red-700 mt-0.5">
            {stats.rotten}
          </div>
        </div>
        <div className="lg:border-l lg:border-slate-100 lg:pl-5">
          <div className="text-xs text-slate-500">Average Confidence</div>
          <div className="text-2xl font-mono font-semibold tabular-nums text-slate-900 mt-0.5">
            {stats.avgConf.toFixed(1)}%
          </div>
        </div>
      </div>

      {/* Filters + table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by produce, batch, or file..."
              className="pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-md w-64 focus:border-teal-700 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-0.5 bg-slate-100 p-0.5 rounded-md self-start sm:self-auto">
            {(['all', 'Fresh', 'Rotten'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setFilterStatus(status)}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  filterStatus === status
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {status === 'all' ? 'All Records' : status}
              </button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <div className="p-8 space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-10 bg-slate-100 rounded animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <p className="text-sm font-semibold text-slate-900">No inspection records yet</p>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              {records.length === 0
                ? 'Run an analysis on a fruit or vegetable image to populate your quality audit log.'
                : 'No records match your current search or freshness filter.'}
            </p>
            {records.length === 0 && (
              <button
                type="button"
                onClick={onGoToInspect}
                className="inline-flex items-center px-4 py-2 text-xs font-semibold text-white bg-teal-700 rounded-md hover:bg-teal-800"
              >
                Inspect First Specimen
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-5 font-medium">Timestamp</th>
                  <th className="py-2.5 px-4 font-medium">Batch</th>
                  <th className="py-2.5 px-4 font-medium">Specimen</th>
                  <th className="py-2.5 px-4 font-medium">Produce</th>
                  <th className="py-2.5 px-4 font-medium">Verdict</th>
                  <th className="py-2.5 px-4 font-medium text-right">Confidence</th>
                  <th className="py-2.5 px-4 font-medium">Grade</th>
                  <th className="py-2.5 px-4 font-medium text-right">Defects</th>
                  <th className="py-2.5 px-5 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-5 font-mono text-xs tabular-nums text-slate-500 whitespace-nowrap">
                      {new Date(rec.createdAtIso).toLocaleString()}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-xs text-slate-700 whitespace-nowrap">
                      {rec.batchCode}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-slate-800 max-w-[180px] truncate">
                      {rec.sampleName}
                    </td>
                    <td className="py-2.5 px-4 text-xs font-medium text-slate-900 whitespace-nowrap">
                      {rec.produceType}
                    </td>
                    <td
                      className={`py-2.5 px-4 text-xs font-semibold whitespace-nowrap ${
                        rec.freshnessClass === 'Fresh'
                          ? 'text-green-700'
                          : rec.freshnessClass === 'Rotten'
                            ? 'text-red-700'
                            : 'text-amber-700'
                      }`}
                    >
                      {rec.freshnessClass}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-xs tabular-nums text-right text-slate-800">
                      {rec.confidence.toFixed(1)}%
                    </td>
                    <td className="py-2.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {rec.qualityGrade}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-xs tabular-nums text-right text-slate-600">
                      {rec.defectCount}
                    </td>
                    <td className="py-2.5 px-5 text-right whitespace-nowrap">
                      {confirmDeleteId === rec.id ? (
                        <div className="inline-flex items-center gap-2 text-xs">
                          <button
                            type="button"
                            disabled={deletingId === rec.id}
                            onClick={() => void handleConfirmDelete(rec.id)}
                            className="font-semibold text-red-700 hover:text-red-800"
                          >
                            {deletingId === rec.id ? 'Removing...' : 'Confirm'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="text-slate-500 hover:text-slate-800"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(rec.id)}
                          aria-label={`Delete ${rec.sampleName}`}
                          className="text-slate-400 hover:text-red-700 transition-colors p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
