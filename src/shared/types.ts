export type FreshnessClass = 'Fresh' | 'Rotten' | 'Unknown';

export type QualityGrade =
  | 'Grade A (Prime)'
  | 'Grade B (Acceptable)'
  | 'Reject (Spoiled)'
  | 'N/A';

export type DefectSeverity = 'low' | 'moderate' | 'severe';

export interface SurfaceDefect {
  label: string;
  severity: DefectSeverity;
  description: string;
}

export interface GradCamRegion {
  x: number; // normalized 0..1 center X
  y: number; // normalized 0..1 center Y
  rx: number; // normalized radius X (0.04..0.45)
  ry: number; // normalized radius Y (0.04..0.45)
  intensity: number; // 0..1 activation strength
  label: string;
}

export interface TopPrediction {
  label: string;
  displayName: string;
  probability: number; // 0..100
}

export interface InspectionResult {
  isProduce: boolean;
  detectedObject: string;
  produceType: string;
  freshnessClass: FreshnessClass;
  predictedLabel: string;
  confidence: number; // 0..100
  freshProbability: number; // 0..100
  rottenProbability: number; // 0..100
  topPredictions: TopPrediction[];
  qualityGrade: QualityGrade;
  shelfLifeEstimate: string;
  surfaceDefects: SurfaceDefect[];
  gradCamRegions: GradCamRegion[];
  visualExplanation: string;
  storageRecommendation: string;
  aiGovernanceNote: string;
  analyzedAt: string; // ISO string
  inferenceMs: number;
  imageWidth?: number;
  imageHeight?: number;
  fileName?: string;
}

/**
 * Compact Firestore-persisted inspection record (never stores base64 images).
 */
export interface InspectionRecord {
  id: string;
  ownerId: string;
  sampleName: string;
  produceType: string;
  freshnessClass: FreshnessClass;
  predictedLabel: string;
  confidence: number;
  freshProbability: number;
  rottenProbability: number;
  qualityGrade: QualityGrade;
  shelfLifeEstimate: string;
  visualExplanation: string;
  storageRecommendation: string;
  defectCount: number;
  inferenceMs: number;
  batchCode: string;
  createdAt?: unknown; // Firestore FieldValue serverTimestamp or ISO display string
  createdAtIso: string;
  source: 'upload' | 'sample' | 'camera';
  topDefects: string[];
}

export interface ValidationCheckResult {
  id: string;
  category: 'Input Guard' | 'Inference API' | 'Explainable AI' | 'Report Export' | 'Reliability';
  name: string;
  description: string;
  status: 'idle' | 'running' | 'pass' | 'fail';
  durationMs?: number;
  detail?: string;
}

export interface ValidationRunRecord {
  id: string;
  ownerId: string;
  passedCount: number;
  failedCount: number;
  totalCount: number;
  summary: string;
  createdAt?: unknown;
  createdAtIso: string;
}

export type ActiveTab = 'inspect' | 'architecture' | 'evaluation' | 'history' | 'validation';

export type GradCamColormap = 'turbo' | 'jet' | 'viridis' | 'inferno';
export type GradCamViewMode = 'overlay' | 'side-by-side' | 'original' | 'heatmap';
