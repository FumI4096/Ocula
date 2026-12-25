# Ocula — Real-Time Ocular Fatigue Detection

**Ocula** is a privacy-first, browser-based ocular fatigue monitoring and healthcare wellness intervention web app. Using a standard webcam, it tracks facial landmarks and ocular biomarkers **100% locally on-device**—no video frames are ever uploaded or stored remotely.

**Live Demo:** https://fumi4096.github.io/Ocula/  
*(Includes a built-in **Demo Mode** so you can preview Alert, Drowsy, and Fatigued states without enabling your webcam.)*

---

## Why Ocula?
Drowsiness and ocular strain show up in subtle eye-behavior patterns—slower blinks, sagging eyelids, rising eye-closure percentages—minutes before people consciously realize they are exhausted. Ocula turns those signals into a calm, real-time intervention (20-20-20 eye-rest prompts and an optional soft chime) directly in the browser.

---

## Project Roadmap: Phase 1 vs. Phase 2

Ocula is architected around a pluggable `FatigueEngine` interface (`src/engine/FatigueEngine.ts`) so the app cleanly separates **Phase 1 (Applied Computer Vision & Signal Processing)** from **Phase 2 (Custom-Trained Deep Learning)**—and will let users toggle between both engines live in the UI.

### Phase 1 — Landmark Geometry & Temporal Multi-Signal Engine *(Completed)*

Phase 1 pairs a pre-trained browser-side neural network for facial tracking with a custom, calibrated signal-processing engine designed to minimize real-world false positives.

- **Vision Backbone (Pre-trained CNN):**
  - Runs Google's **MediaPipe Face Landmarker (`face_landmarker.task`, float16)** via `@mediapipe/tasks-vision` using WebAssembly + WebGL GPU acceleration (with automatic CPU fallback).
  - Under the hood, this runs a two-stage CNN pipeline (**BlazeFace** detector + **478-point 3D Face Mesh**) plus **52 ARKit-compatible facial blendshapes** at 30+ FPS locally in the browser.
- **5-Second Personal Calibration:**
  - Records your natural open-eye **EAR** and resting head posture before monitoring starts.
  - Drops the lowest 25% of calibration frames so accidental blinks never skew your baseline, setting your personal closed-eye cutoff to `0.74 × baseline EAR` (with a *Skip / Use Defaults* option).
- **Multi-Signal Fatigue Scoring (`0–100`):**
  - **Eye Aspect Ratio (EAR):** Scale-invariant vertical-to-horizontal eyelid ratio smoothed with an Exponential Moving Average (EMA) and plotted on a live auto-scaling timeline.
  - **Floored 60s PERCLOS:** Time-weighted percentage of eye closure over a rolling 60-second window with a 30-second minimum denominator floor so brief closures early in a session never cause artificial spikes.
  - **Resting Eyelid Droop:** Compares your 15-second rolling open-eye EAR against your calibrated baseline to detect heavy eyelids even while eyes remain open.
  - **Blink Dynamics & Microsleeps:** Tracks blinks/min, average blink duration (flagging repeated slow blinks `≥ 400 ms`), and prolonged closures (`≥ 950 ms`).
  - **Supporting Context:** **Mouth Aspect Ratio (MAR)** for sustained yawns and calibrated **head pitch** for downward nodding.
- **Real-World False-Positive Defenses:**
  - **Blendshape Smile Gating:** Reads MediaPipe `mouthSmile` and `cheekSquint` blendshapes to pause eye-closure scoring during genuine smiles/laughing (preventing Duchenne-smile squints from triggering false drowsiness).
  - **Intentional Eye Rest (`Eyes Resting`):** Recognizes upright, smooth closures lasting `≥ 4s` with no prior fatigue buildup and pauses alarms instead of misclassifying intentional rest as a microsleep.
  - **Multi-Signal Guard:** Prevents a single isolated cue from jumping straight to `Fatigued` (`≥ 65`); reaching high fatigue requires corroborating signals or a sustained temporal pattern.
- **Clinical Cockpit UX & CI/CD:**
  - Dedicated **Home** landing page + single-screen **Monitor** cockpit (camera, live EAR timeline, Fatigue Index gauge, and `2×3` KPI grid visible without scrolling).
  - Zero-layout-shift HUD alert bar docked inside the camera viewport with 20-20-20 recovery prompts and a toggleable Web Audio API chime.
  - Automated **GitHub Actions CI/CD** (`.github/workflows/deploy.yml`) running TypeScript type-checking, Vite production builds, and automatic deployment to GitHub Pages on every push to `main`.

---

### Phase 2 — Custom-Trained CNN Eye Classifier *(Planned)*

Phase 2 replaces geometric EAR thresholding with a custom deep learning classifier trained end-to-end and deployed directly inside the browser.

- **Dataset:** Public open-source **MRL Eye Dataset** (80,000+ labeled open/closed eye patches covering diverse lighting, reflections, and eyeglasses).
- **Model & Training Pipeline:**
  - Fine-tune a lightweight **MobileNetV2** convolutional neural network via transfer learning in Python (PyTorch / TensorFlow on Google Colab).
  - Evaluate on a held-out test split (Accuracy, Precision, Recall, F1 score, and Confusion Matrix) to document real-world performance.
- **Client-Side Browser Deployment:**
  - Export the trained model to **ONNX** and run inference locally via **ONNX Runtime Web**, using MediaPipe landmarks to crop left/right eye regions of interest (ROIs) per frame.
- **Live Engine Comparison:**
  - Plug the ONNX classifier into the existing `FatigueEngine` interface and activate the **Custom CNN (Stage 2)** toggle in the header so visitors can compare **Phase 1 (Landmark Geometry)** vs. **Phase 2 (Custom CNN)** side-by-side—especially with glasses and dim lighting.

---

## Architecture

```text
Webcam Frame (Local Browser)
   │
   ▼
MediaPipe Face Landmarker (WebGL / WASM)
   ├── 478 3D Facial Landmarks ──► EAR, MAR, Head Pitch, Eyelid Droop
   └── 52 ARKit Blendshapes    ──► Duchenne Smile Gating
   │
   ▼
Pluggable FatigueEngine Interface
   ├── Phase 1: LandmarkFatigueEngine (Active)
   └── Phase 2: Custom MobileNetV2 ONNX CNN (Planned)
   │
   ▼
Clinical Cockpit Dashboard
   ├── Fatigue Index Gauge (0–100) + 2×3 Biometric KPIs
   ├── Live Auto-Scaling EAR Timeline
   └── Docked HUD Intervention Alert + Gentle Web Audio Chime
```

### Project Structure

```text
src/
├── components/
│   ├── HomePage.tsx            # Clinical landing page & architecture overview
│   ├── Header.tsx              # Navigation & Phase 1 / Phase 2 engine switcher
│   ├── CameraViewport.tsx      # Mirrored webcam, landmark overlay, 5s calibration & Demo Mode
│   ├── FatigueGauge.tsx        # Semicircular 0–100 gauge & active signal triggers
│   ├── MetricsGrid.tsx         # 2×3 biometric KPI cards
│   ├── TelemetryChart.tsx      # Dynamic-ceiling real-time SVG EAR chart
│   └── InterventionBanner.tsx  # Zero-shift HUD recovery alert overlay
├── engine/
│   ├── FatigueEngine.ts        # Pluggable engine interface
│   ├── LandmarkFatigueEngine.ts# Phase 1 temporal multi-signal fatigue engine
│   ├── CnnPlaceholderEngine.ts # Phase 2 CNN roadmap metadata
│   ├── faceLandmarker.ts       # Lazy-loaded MediaPipe FaceLandmarker wrapper
│   ├── landmarks.ts            # EAR, MAR, and head-pitch geometry math
│   └── simulator.ts            # Synthetic telemetry generator for Demo Mode
├── types/
│   └── fatigue.ts              # Core biometric & calibration TypeScript types
└── utils/
    ├── audio.ts                # Gentle Web Audio API chime synthesizer
    └── overlay.ts              # HTML5 canvas eye/mouth landmark renderer
```

---

## Tech Stack
- **Frontend:** React 19, TypeScript, Vite 6, Tailwind CSS v4, Lucide Icons
- **Computer Vision:** `@mediapipe/tasks-vision` (Face Landmarker + Blendshapes)
- **Audio:** Web Audio API (zero external audio dependencies)
- **CI/CD & Hosting:** GitHub Actions → GitHub Pages

---

## Local Development

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Type-check and build for production
npm run build
```

---

## Disclaimer
Ocula is a wellness, research, and portfolio prototype for ocular fatigue awareness. It is **not** a certified medical diagnostic device and should not be used for safety-critical or clinical decision-making.
