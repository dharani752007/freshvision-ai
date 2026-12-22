/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { LogIn, LogOut } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { InspectWorkspace } from './components/InspectWorkspace';
import { ArchitectureLab } from './components/ArchitectureLab';
import { EvaluationLab } from './components/EvaluationLab';
import { HistoryView } from './components/HistoryView';
import { ValidationLab } from './components/ValidationLab';
import { auth, googleProvider } from './lib/firebase';
import {
  deleteInspectionRecord,
  fetchInspectionRecords,
  saveInspectionRecord,
  saveValidationRun,
  toInspectionRecordDraft,
} from './lib/inspectionStore';
import { OBJECTIVE_OVERVIEW } from './shared/curriculumData';
import type { ActiveTab, InspectionRecord, InspectionResult } from './shared/types';

const NAV_ITEMS: { id: ActiveTab; label: string }[] = [
  { id: 'inspect', label: 'Inspect' },
  { id: 'architecture', label: 'Architecture' },
  { id: 'evaluation', label: 'Evaluation' },
  { id: 'history', label: 'History' },
  { id: 'validation', label: 'Validation' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('inspect');
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [cloudRecords, setCloudRecords] = useState<InspectionRecord[]>([]);
  const [guestRecords, setGuestRecords] = useState<InspectionRecord[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const loadCloudRecords = useCallback(async (uid: string) => {
    setIsLoadingHistory(true);
    try {
      const list = await fetchInspectionRecords(uid);
      setCloudRecords(list);
    } catch (err) {
      console.error('Failed to fetch inspection records:', err);
    } finally {
      setIsLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    if (!authReady) return;
    if (user?.uid) {
      void loadCloudRecords(user.uid);
    } else {
      setCloudRecords([]);
    }
  }, [authReady, user?.uid, loadCloudRecords]);

  const handleSignIn = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError('Sign-in could not complete. Please allow pop-ups and try again.');
      }
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    await signOut(auth);
  }, []);

  const handleSaveInspection = useCallback(
    async (
      result: InspectionResult,
      meta: { sampleName: string; batchCode: string; source: 'upload' | 'sample' | 'camera' },
    ) => {
      const ownerId = user?.uid ?? 'guest_local';
      const draft = toInspectionRecordDraft(result, {
        ownerId,
        sampleName: meta.sampleName,
        batchCode: meta.batchCode,
        source: meta.source,
      });

      if (user?.uid) {
        await saveInspectionRecord(draft);
        setCloudRecords((prev) => [draft, ...prev]);
      } else {
        setGuestRecords((prev) => [draft, ...prev]);
      }
    },
    [user?.uid],
  );

  const handleDeleteRecord = useCallback(
    async (id: string) => {
      if (user?.uid) {
        await deleteInspectionRecord(user.uid, id);
        setCloudRecords((prev) => prev.filter((r) => r.id !== id));
      } else {
        setGuestRecords((prev) => prev.filter((r) => r.id !== id));
      }
    },
    [user?.uid],
  );

  const handleSaveValidationRun = useCallback(
    async (passed: number, failed: number, total: number, summary: string) => {
      if (!user?.uid) return;
      await saveValidationRun(user.uid, passed, failed, total, summary);
    },
    [user?.uid],
  );

  const activeRecords = user?.uid ? cloudRecords : guestRecords;
  const inspectorName = user?.displayName || user?.email || 'Quality Inspector';

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
        {/* Top Bar Contract: strictly 3 zones separated by gap-8 */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
          <div className="max-w-[1360px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
            {/* Zone 1: Brand wordmark (single text element) */}
            <button
              type="button"
              onClick={() => setActiveTab('inspect')}
              className="text-base sm:text-lg font-semibold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
            >
              FreshVision AI
            </button>

            {/* Zone 2: 5 concise single-line nav links */}
            <nav className="hidden md:flex items-center gap-6 h-full" aria-label="Primary navigation">
              {NAV_ITEMS.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`h-full inline-flex items-center text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'border-teal-700 text-slate-900'
                        : 'border-transparent text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>

            {/* Zone 3: 1 primary action */}
            <div className="flex items-center shrink-0">
              {user ? (
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                  title={user.email || 'Signed in'}
                >
                  <span className="max-w-[120px] truncate hidden sm:inline">
                    {user.displayName?.split(' ')[0] || 'Account'}
                  </span>
                  <LogOut className="w-3.5 h-3.5 text-slate-500" />
                  <span className="sm:hidden">Sign out</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleSignIn()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  Sign in
                </button>
              )}
            </div>
          </div>

          {/* Mobile compact nav strip */}
          <nav
            className="md:hidden flex items-center gap-1 overflow-x-auto px-4 border-t border-slate-100 bg-white"
            aria-label="Mobile navigation"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-2 px-3 text-xs font-medium border-b-2 whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'border-teal-700 text-slate-900'
                      : 'border-transparent text-slate-600'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        </header>

        {authError && (
          <div className="max-w-[1360px] mx-auto px-4 sm:px-6 pt-4 w-full">
            <div className="text-xs text-red-800 bg-red-50 border border-red-200 rounded-md px-3 py-2 flex items-center justify-between gap-2">
              <span>{authError}</span>
              <button
                type="button"
                onClick={() => setAuthError(null)}
                className="font-semibold text-red-700 hover:underline"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Main Workspace Container */}
        <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 py-6 sm:py-8">
          {activeTab === 'inspect' && (
            <InspectWorkspace
              inspectorName={inspectorName}
              isSignedIn={Boolean(user)}
              onRequireSignIn={() => void handleSignIn()}
              onSaveResult={handleSaveInspection}
            />
          )}

          {activeTab === 'architecture' && <ArchitectureLab />}

          {activeTab === 'evaluation' && <EvaluationLab />}

          {activeTab === 'history' && (
            <HistoryView
              records={activeRecords}
              isLoading={isLoadingHistory}
              isSignedIn={Boolean(user)}
              inspectorName={inspectorName}
              onSignIn={() => void handleSignIn()}
              onDeleteRecord={handleDeleteRecord}
              onGoToInspect={() => setActiveTab('inspect')}
            />
          )}

          {activeTab === 'validation' && (
            <ValidationLab
              isSignedIn={Boolean(user)}
              onSaveValidationRun={handleSaveValidationRun}
            />
          )}
        </main>

        {/* Quiet curriculum footer */}
        <footer className="border-t border-slate-200 bg-white mt-auto">
          <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-6 space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {OBJECTIVE_OVERVIEW.map((obj) => (
                <button
                  key={obj.num}
                  type="button"
                  onClick={() => {
                    if (obj.num === '01' || obj.num === '02') setActiveTab('architecture');
                    else if (obj.num === '03') setActiveTab('evaluation');
                    else if (obj.num === '04') setActiveTab('inspect');
                    else setActiveTab('validation');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="text-left group"
                >
                  <div className="text-[11px] font-mono text-teal-700 font-medium">
                    Objective {obj.num}
                  </div>
                  <div className="text-xs font-semibold text-slate-900 group-hover:text-teal-800 transition-colors mt-0.5">
                    {obj.title}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                    {obj.skills}
                  </div>
                </button>
              ))}
            </div>
            <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500">
              <span>FreshVision AI · Food Freshness Detection &amp; Quality Inspection System</span>
              <span>Automated inspection supports human quality control</span>
            </div>
          </div>
        </footer>
      </div>
    </ErrorBoundary>
  );
}
