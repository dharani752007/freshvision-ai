# FreshVision AI — Intelligent Food Freshness Detection & Quality Inspection System

An image-based produce inspection workbench that identifies fruit and vegetable types, classifies freshness as **Fresh** or **Rotten**, reports calibrated confidence scores, generates interactive **Grad-CAM** visual explanations, stores cloud-synced inspection audit logs, and exports downloadable **PDF** and **CSV** inspection reports.

## Live Application

- **Working Frontend URL:** [https://ais-pre-ehx42h5t7rvcjj77dvaqtq-1036212043153.asia-northeast1.run.app](https://ais-pre-ehx42h5t7rvcjj77dvaqtq-1036212043153.asia-northeast1.run.app)

> **Note:** If you publish updates from AI Studio, replace the URL above with your latest published app URL if it changes.

---

## Project Objectives & Curriculum Modules

1. **Dataset & CNN Architecture (`Architecture` tab)**
   - 20-class produce taxonomy (10 fruits & vegetables × Fresh/Rotten): Apple, Banana, Tomato, Orange, Potato, Cucumber, Bell Pepper, Strawberry, Carrot, and Grape.
   - Interactive taxonomy explorer with train/validation/test split counts and visual indicators.
   - EfficientNet-B0 layer specification highlighting the `top_activation` (`7×7×1280`) Grad-CAM target layer.

2. **Image Preprocessing & Transfer Learning (`Architecture` tab)**
   - Interactive augmentation & tensor simulator (flip, rotation, zoom, brightness, contrast, `224×224×3` tensor preview).
   - Copyable TensorFlow/Keras preprocessing, EfficientNet-B0 head, and Grad-CAM Python scripts.

3. **Two-Stage Training & Model Evaluation (`Evaluation` tab)**
   - Course reference benchmark for two-stage EfficientNet-B0 fine-tuning (frozen head epochs 1–10, unfrozen top 30 layers epochs 11–22).
   - Interactive accuracy and cross-entropy loss curves, 20×20 confusion matrix heatmap, sortable per-class Precision/Recall/F1 table, and Vertex AI custom training configuration.

4. **Explainable AI, Web Inspection & Reports (`Inspect` & `History` tabs)**
   - Drag-and-drop image upload (JPEG, PNG, WebP, GIF up to 8 MB) plus 6 built-in studio lab reference specimens.
   - Server-side multimodal vision analysis via `/api/inspect` with automatic non-produce detection and strict input validation.
   - Interactive HTML5 `<canvas>` **Grad-CAM viewer** with Overlay, Compare, Heatmap, and Original modes, 4 colormaps (Turbo, Jet, Viridis, Inferno), opacity/threshold sliders, ROI labels, and live coordinate probe.
   - One-click **PDF report** (embeds original specimen + Grad-CAM overlay + metrics/defects tables) and **CSV export** (single inspection and batch audit log).
   - Optional Google Sign-In with **Firebase Authentication** and **Cloud Firestore** to persist immutable, owner-scoped inspection records across sessions.

5. **System Validation & Reliability Testing (`Validation` tab)**
   - Live browser test suite verifying `/api/health`, unsupported MIME rejection, empty/corrupt payload rejection, valid image guard, Grad-CAM canvas rendering, RFC-4180 CSV escaping, and PDF binary integrity.
   - AI ethics & governance checklist covering human-in-the-loop escalation, privacy, and audit immutability.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Recharts, Lucide Icons
- **Backend:** Express (`server.ts`) with Vite dev middleware and server-side `@google/genai` integration
- **Explainability & Exports:** HTML5 Canvas Grad-CAM renderer, `jsPDF`, `jspdf-autotable`
- **Persistence & Auth:** Firebase Authentication (Google Sign-In) & Cloud Firestore (`firestore.rules` + `firebase-blueprint.json`)

---

## Project Structure

```text
├── server.ts                       # Full-stack Express server (/api/inspect, /api/health, /api/validate-input)
├── firebase-blueprint.json         # Firestore entity & collection schema blueprint
├── firestore.rules                 # Owner-isolated, immutable audit log security rules
├── index.html                      # Entry HTML & font imports
├── .env.example                    # Required environment variables template
└── src/
    ├── App.tsx                     # App shell, navigation, auth state, and Firestore sync
    ├── index.css                   # Tailwind v4 theme & typography tokens
    ├── lib/
    │   ├── firebase.ts             # Firebase Auth & Firestore initialization (HTTP long-polling)
    │   ├── inspectionStore.ts      # Firestore CRUD helpers for inspections & validation runs
    │   └── reportExports.ts        # PDF & CSV single/batch report generators
    ├── shared/
    │   ├── types.ts                # Shared TypeScript interfaces
    │   ├── curriculumData.ts       # 20-class taxonomy, EfficientNet-B0 specs, benchmark metrics & code snippets
    │   └── sampleAssets.ts         # Built-in lab reference produce specimen paths
    └── components/
        ├── InspectWorkspace.tsx    # Live image inspection workspace
        ├── GradCamViewer.tsx       # Interactive Grad-CAM canvas viewer
        ├── ArchitectureLab.tsx     # Objectives 1 & 2 lab
        ├── EvaluationLab.tsx       # Objective 3 evaluation & confusion matrix lab
        ├── HistoryView.tsx         # Persistent inspection records & batch exports
        ├── ValidationLab.tsx       # Objective 5 automated test suite
        └── ErrorBoundary.tsx       # Runtime error boundary
```

---

## Local Development

### Prerequisites

- Node.js 20+
- A Gemini API key set as `GEMINI_API_KEY`
- (Optional) A Firebase project configured in `firebase-applet-config.json` for Google Sign-In and Firestore persistence

### Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy environment variables and add your key:
   ```bash
   cp .env.example .env
   ```
   Set `GEMINI_API_KEY` (and `APP_URL` if needed) in `.env`.
3. Start the full-stack development server (port `3000`):
   ```bash
   npm run dev
   ```
4. Type-check and build for production:
   ```bash
   npm run lint
   npm run build
   npm start
   ```

---

## API Endpoints

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Returns server status, supported class count (`20`), and Gemini configuration boolean. |
| `POST` | `/api/validate-input` | Validates image MIME type, base64 integrity, and 8 MB size limit. |
| `POST` | `/api/inspect` | Runs multimodal food freshness inspection and returns structured classification, defects, and Grad-CAM focus regions. |

---

## Security & Governance Notes

- Never commit `.env` files or API keys to GitHub.
- Review and harden `firestore.rules` before sharing a production deployment broadly.
- Uploaded specimen images are analyzed transiently and are **not** persisted in Firestore (only compact inspection metadata is stored).
- Automated freshness classifications support—and do not replace—manual food safety inspection.
