import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { InspectionRecord, InspectionResult } from '../shared/types';

function csvEscape(value: unknown): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function buildSingleCsvString(
  result: InspectionResult,
  meta: { sampleName: string; batchCode: string },
): string {
  const headers = [
    'Timestamp',
    'Batch Code',
    'Sample Name',
    'Produce Type',
    'Freshness Class',
    'Predicted Label',
    'Confidence (%)',
    'Fresh Probability (%)',
    'Rotten Probability (%)',
    'Quality Grade',
    'Shelf Life Estimate',
    'Defect Count',
    'Defects',
    'Inference Latency (ms)',
    'Visual Explanation',
    'Storage Recommendation',
  ];
  const row = [
    result.analyzedAt,
    meta.batchCode,
    meta.sampleName,
    result.produceType,
    result.freshnessClass,
    result.predictedLabel,
    result.confidence.toFixed(1),
    result.freshProbability.toFixed(1),
    result.rottenProbability.toFixed(1),
    result.qualityGrade,
    result.shelfLifeEstimate,
    result.surfaceDefects.length,
    result.surfaceDefects.map((d) => `${d.label} (${d.severity})`).join('; '),
    result.inferenceMs,
    result.visualExplanation,
    result.storageRecommendation,
  ];
  return [headers.map(csvEscape).join(','), row.map(csvEscape).join(',')].join('\n');
}

export function downloadSingleCsv(
  result: InspectionResult,
  meta: { sampleName: string; batchCode: string },
) {
  const csv = buildSingleCsvString(result, meta);
  const safeName = result.produceType.toLowerCase().replace(/[^a-z0-9]+/g, '_');
  triggerDownload(
    new Blob([csv], { type: 'text/csv;charset=utf-8;' }),
    `freshvision_${safeName}_${Date.now()}.csv`,
  );
}

export function buildBatchCsvString(records: InspectionRecord[]): string {
  const headers = [
    'Record ID',
    'Timestamp',
    'Batch Code',
    'Sample Name',
    'Source',
    'Produce Type',
    'Freshness Class',
    'Predicted Label',
    'Confidence (%)',
    'Fresh Prob (%)',
    'Rotten Prob (%)',
    'Quality Grade',
    'Shelf Life Estimate',
    'Defect Count',
    'Observed Defects',
    'Inference Latency (ms)',
    'Storage Recommendation',
  ];
  const rows = records.map((r) => [
    r.id,
    r.createdAtIso,
    r.batchCode,
    r.sampleName,
    r.source,
    r.produceType,
    r.freshnessClass,
    r.predictedLabel,
    r.confidence.toFixed(1),
    r.freshProbability.toFixed(1),
    r.rottenProbability.toFixed(1),
    r.qualityGrade,
    r.shelfLifeEstimate,
    r.defectCount,
    r.topDefects.join('; '),
    r.inferenceMs,
    r.storageRecommendation,
  ]);
  return [
    headers.map(csvEscape).join(','),
    ...rows.map((row) => row.map(csvEscape).join(',')),
  ].join('\n');
}

export function downloadBatchCsv(records: InspectionRecord[]) {
  const csv = buildBatchCsvString(records);
  triggerDownload(
    new Blob([csv], { type: 'text/csv;charset=utf-8;' }),
    `freshvision_audit_log_${new Date().toISOString().slice(0, 10)}.csv`,
  );
}

export function generateSinglePdfBlob(
  result: InspectionResult,
  meta: {
    sampleName: string;
    batchCode: string;
    inspectorName: string;
    originalDataUrl?: string | null;
    gradCamDataUrl?: string | null;
  },
): Blob {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header bar
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 24, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('FreshVision AI — Quality Inspection Report', 14, 11);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(203, 213, 225);
  doc.text(
    `Batch: ${meta.batchCode}  |  Generated: ${new Date(result.analyzedAt).toLocaleString()}  |  Inspector: ${meta.inspectorName}`,
    14,
    18,
  );

  // Verdict summary banner
  const isFresh = result.freshnessClass === 'Fresh';
  const isRotten = result.freshnessClass === 'Rotten';
  doc.setFillColor(isFresh ? 240 : isRotten ? 254 : 241, isFresh ? 253 : isRotten ? 242 : 245, isFresh ? 244 : isRotten ? 242 : 249);
  doc.setDrawColor(isFresh ? 21 : isRotten ? 185 : 100, isFresh ? 128 : isRotten ? 28 : 116, isFresh ? 61 : isRotten ? 28 : 139);
  doc.roundedRect(14, 30, pageWidth - 28, 22, 2, 2, 'FD');

  doc.setTextColor(isFresh ? 21 : isRotten ? 185 : 51, isFresh ? 128 : isRotten ? 28 : 65, isFresh ? 61 : isRotten ? 28 : 85);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(`${result.produceType} — ${result.freshnessClass.toUpperCase()}`, 19, 39);

  doc.setTextColor(51, 65, 85);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(
    `Confidence: ${result.confidence.toFixed(1)}%   |   Grade: ${result.qualityGrade}   |   Class: ${result.predictedLabel}`,
    19,
    46,
  );

  let yPos = 59;

  // Embedded imagery (Original + Grad-CAM overlay)
  if (meta.originalDataUrl || meta.gradCamDataUrl) {
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.text('Visual Evidence & Grad-CAM Explainability', 14, yPos);
    yPos += 4;

    const imgW = 84;
    const imgH = 63;
    if (meta.originalDataUrl) {
      try {
        doc.addImage(meta.originalDataUrl, 'JPEG', 14, yPos, imgW, imgH, undefined, 'FAST');
      } catch {
        // Skip unsupported image payload silently
      }
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(71, 85, 105);
      doc.text('Original Input Specimen', 14, yPos + imgH + 4);
    }
    if (meta.gradCamDataUrl) {
      try {
        doc.addImage(meta.gradCamDataUrl, 'PNG', 108, yPos, imgW, imgH, undefined, 'FAST');
      } catch {
        // Skip unsupported image payload silently
      }
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(71, 85, 105);
      doc.text('Grad-CAM Activation Overlay', 108, yPos + imgH + 4);
    }
    yPos += imgH + 12;
  }

  // Quantitative metrics table
  autoTable(doc, {
    startY: yPos,
    head: [['Metric', 'Measured Value', 'Metric', 'Measured Value']],
    body: [
      ['Sample Name', meta.sampleName, 'Produce Type', result.produceType],
      ['Fresh Probability', `${result.freshProbability.toFixed(1)}%`, 'Rotten Probability', `${result.rottenProbability.toFixed(1)}%`],
      ['Quality Grade', result.qualityGrade, 'Shelf-Life Estimate', result.shelfLifeEstimate],
      ['Inference Time', `${result.inferenceMs} ms`, 'Observed Defects', String(result.surfaceDefects.length)],
    ],
    theme: 'grid',
    headStyles: { fillColor: [15, 118, 110], fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59] },
    margin: { left: 14, right: 14 },
  });

  const lastY1 = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? yPos + 36;
  yPos = lastY1 + 8;

  // Defects table
  if (result.surfaceDefects.length > 0) {
    autoTable(doc, {
      startY: yPos,
      head: [['Surface Defect / Feature', 'Severity', 'Observation']],
      body: result.surfaceDefects.map((d) => [d.label, d.severity.toUpperCase(), d.description]),
      theme: 'striped',
      headStyles: { fillColor: [51, 65, 85], fontSize: 8.5 },
      bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59] },
      margin: { left: 14, right: 14 },
    });
    const lastY2 = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? yPos + 28;
    yPos = lastY2 + 8;
  }

  // Visual explanation + recommendation
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text('Grad-CAM Visual Explanation', 14, yPos);
  yPos += 5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85);
  const expLines = doc.splitTextToSize(result.visualExplanation, pageWidth - 28);
  doc.text(expLines, 14, yPos);
  yPos += expLines.length * 4.6 + 6;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text('Cold-Chain Handling Recommendation', 14, yPos);
  yPos += 5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85);
  const recLines = doc.splitTextToSize(result.storageRecommendation, pageWidth - 28);
  doc.text(recLines, 14, yPos);
  yPos += recLines.length * 4.6 + 6;

  // Governance footer
  doc.setDrawColor(226, 232, 240);
  doc.line(14, 274, pageWidth - 14, 274);
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  const govLines = doc.splitTextToSize(
    `AI Governance Note: ${result.aiGovernanceNote}`,
    pageWidth - 28,
  );
  doc.text(govLines, 14, 279);
  doc.text('FreshVision AI · Quality Inspection Record', 14, 289);

  return doc.output('blob');
}

export function downloadSinglePdf(
  result: InspectionResult,
  meta: {
    sampleName: string;
    batchCode: string;
    inspectorName: string;
    originalDataUrl?: string | null;
    gradCamDataUrl?: string | null;
  },
) {
  const blob = generateSinglePdfBlob(result, meta);
  const safeName = result.produceType.toLowerCase().replace(/[^a-z0-9]+/g, '_');
  triggerDownload(blob, `freshvision_report_${safeName}_${Date.now()}.pdf`);
}

export function downloadBatchPdf(records: InspectionRecord[], inspectorName: string) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 22, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('FreshVision AI — Batch Quality Audit Log', 14, 10);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(203, 213, 225);
  const freshCount = records.filter((r) => r.freshnessClass === 'Fresh').length;
  const rottenCount = records.filter((r) => r.freshnessClass === 'Rotten').length;
  const avgConf =
    records.length > 0
      ? records.reduce((acc, r) => acc + r.confidence, 0) / records.length
      : 0;
  doc.text(
    `Generated: ${new Date().toLocaleString()}  |  Inspector: ${inspectorName}  |  Total: ${records.length}  |  Fresh: ${freshCount}  |  Rotten: ${rottenCount}  |  Avg Confidence: ${avgConf.toFixed(1)}%`,
    14,
    17,
  );

  autoTable(doc, {
    startY: 28,
    head: [
      ['Date', 'Batch', 'Sample', 'Produce', 'Status', 'Conf %', 'Grade', 'Defects', 'Shelf-Life'],
    ],
    body: records.map((r) => [
      new Date(r.createdAtIso).toLocaleDateString(),
      r.batchCode,
      r.sampleName.slice(0, 26),
      r.produceType,
      r.freshnessClass,
      `${r.confidence.toFixed(1)}%`,
      r.qualityGrade,
      String(r.defectCount),
      r.shelfLifeEstimate.slice(0, 30),
    ]),
    theme: 'striped',
    headStyles: { fillColor: [15, 118, 110], fontSize: 8 },
    bodyStyles: { fontSize: 7.5, textColor: [30, 41, 59] },
    margin: { left: 14, right: 14 },
  });

  const blob = doc.output('blob');
  triggerDownload(blob, `freshvision_batch_audit_${new Date().toISOString().slice(0, 10)}.pdf`);
}
