import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import type { InspectionRecord, InspectionResult, ValidationRunRecord } from '../shared/types';

function clamp(n: number, min: number, max: number): number {
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min;
}

export function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
}

export function toInspectionRecordDraft(
  result: InspectionResult,
  opts: {
    ownerId: string;
    sampleName: string;
    batchCode: string;
    source: 'upload' | 'sample' | 'camera';
  },
): InspectionRecord {
  const id = makeSafeId('insp');
  return {
    id,
    ownerId: opts.ownerId,
    sampleName: (opts.sampleName || 'Unnamed specimen').slice(0, 120),
    produceType: (result.produceType || 'Produce').slice(0, 64),
    freshnessClass: result.freshnessClass,
    predictedLabel: (result.predictedLabel || 'unknown').slice(0, 64),
    confidence: Math.round(clamp(result.confidence, 0, 100) * 10) / 10,
    freshProbability: Math.round(clamp(result.freshProbability, 0, 100) * 10) / 10,
    rottenProbability: Math.round(clamp(result.rottenProbability, 0, 100) * 10) / 10,
    qualityGrade: result.qualityGrade,
    shelfLifeEstimate: (result.shelfLifeEstimate || '').slice(0, 120),
    visualExplanation: (result.visualExplanation || '').slice(0, 600),
    storageRecommendation: (result.storageRecommendation || '').slice(0, 320),
    defectCount: Math.min(20, Math.max(0, Math.round(result.surfaceDefects.length))),
    inferenceMs: Math.min(120000, Math.max(0, Math.round(result.inferenceMs))),
    batchCode: (opts.batchCode || 'LOT-2026-01').slice(0, 48),
    source: opts.source,
    topDefects: result.surfaceDefects.slice(0, 6).map((d) => d.label.slice(0, 64)),
    createdAtIso: result.analyzedAt || new Date().toISOString(),
  };
}

export async function saveInspectionRecord(record: InspectionRecord): Promise<void> {
  const path = `users/${record.ownerId}/inspections/${record.id}`;
  try {
    const payload = {
      ownerId: record.ownerId,
      sampleName: record.sampleName.slice(0, 120),
      produceType: record.produceType.slice(0, 64),
      freshnessClass: record.freshnessClass,
      predictedLabel: record.predictedLabel.slice(0, 64),
      confidence: clamp(record.confidence, 0, 100),
      freshProbability: clamp(record.freshProbability, 0, 100),
      rottenProbability: clamp(record.rottenProbability, 0, 100),
      qualityGrade: record.qualityGrade,
      shelfLifeEstimate: record.shelfLifeEstimate.slice(0, 120),
      visualExplanation: record.visualExplanation.slice(0, 600),
      storageRecommendation: record.storageRecommendation.slice(0, 320),
      defectCount: Math.min(20, Math.max(0, Math.round(record.defectCount))),
      inferenceMs: Math.min(120000, Math.max(0, Math.round(record.inferenceMs))),
      batchCode: record.batchCode.slice(0, 48),
      source: record.source,
      topDefects: record.topDefects.slice(0, 6).map((d) => d.slice(0, 64)),
      createdAtIso: record.createdAtIso.slice(0, 40),
      createdAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'users', record.ownerId, 'inspections', record.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchInspectionRecords(userId: string): Promise<InspectionRecord[]> {
  const colPath = `users/${userId}/inspections`;
  try {
    const q = query(
      collection(db, 'users', userId, 'inspections'),
      where('ownerId', '==', userId),
      limit(100),
    );
    const snap = await getDocs(q);
    const records = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId ?? userId),
        sampleName: String(data.sampleName ?? ''),
        produceType: String(data.produceType ?? ''),
        freshnessClass: data.freshnessClass ?? 'Unknown',
        predictedLabel: String(data.predictedLabel ?? ''),
        confidence: Number(data.confidence ?? 0),
        freshProbability: Number(data.freshProbability ?? 0),
        rottenProbability: Number(data.rottenProbability ?? 0),
        qualityGrade: data.qualityGrade ?? 'N/A',
        shelfLifeEstimate: String(data.shelfLifeEstimate ?? ''),
        visualExplanation: String(data.visualExplanation ?? ''),
        storageRecommendation: String(data.storageRecommendation ?? ''),
        defectCount: Number(data.defectCount ?? 0),
        inferenceMs: Number(data.inferenceMs ?? 0),
        batchCode: String(data.batchCode ?? 'LOT-01'),
        source: data.source ?? 'upload',
        topDefects: Array.isArray(data.topDefects) ? data.topDefects.map(String) : [],
        createdAtIso: String(data.createdAtIso ?? new Date().toISOString()),
      } as InspectionRecord;
    });
    return records.sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function deleteInspectionRecord(userId: string, recordId: string): Promise<void> {
  const path = `users/${userId}/inspections/${recordId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'inspections', recordId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveValidationRun(
  userId: string,
  passedCount: number,
  failedCount: number,
  totalCount: number,
  summary: string,
): Promise<ValidationRunRecord> {
  const id = makeSafeId('val');
  const createdAtIso = new Date().toISOString();
  const path = `users/${userId}/validationRuns/${id}`;
  try {
    await setDoc(doc(db, 'users', userId, 'validationRuns', id), {
      ownerId: userId,
      passedCount,
      failedCount,
      totalCount,
      summary: summary.slice(0, 240),
      createdAtIso,
      createdAt: serverTimestamp(),
    });
    return { id, ownerId: userId, passedCount, failedCount, totalCount, summary, createdAtIso };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
