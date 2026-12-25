# Ocula — Real-Time Ocular Fatigue Detection

**Ocula** is a privacy-first, browser-based ocular fatigue monitor and wellness intervention web app. All computer vision and neural-network inference run **100% locally on-device**—no video is ever uploaded or stored remotely.

**Live Demo:** https://fumi4096.github.io/Ocula/ *(includes a webcam-free **Demo Mode**)*  
**Hugging Face Model:** https://huggingface.co/Fumiipo2/ocula-eye-state-mobilenetv2

---

## Dual-Engine Architecture

Built behind a pluggable `FatigueEngine` interface so users can toggle live between **Phase 1** and **Phase 2** right from the header.

### Phase 1 — Landmark Geometry & Multi-Signal Engine *(Completed)*
- **Vision Backbone:** Google **MediaPipe Face Landmarker** (`float16`, BlazeFace + 478-point Face Mesh + 52 ARKit Blendshapes) running via WebGL/WASM.
- **Personal Calibration:** 5-second guided baseline capture (trimmed mean ignores blinks; cutoff at `0.74 × baseline EAR`) with aspect-ratio-corrected geometry across desktop and portrait mobile cameras.
- **Biometric Signals (`0–100` Fatigue Index):** Eye Aspect Ratio (**EAR**) with auto-scaling timeline, floored **60s PERCLOS**, resting **eyelid droop**, **blink rate/duration**, **microsleeps**, **yawning (MAR)**, and **head pitch**.
- **False-Positive Defenses:** Blendshape **Duchenne smile gating**, intentional **`Eyes Resting`** pause (`≥ 4s` upright closure without prior fatigue), and a **multi-signal guard**.

### Phase 2 — Custom MobileNetV2 CNN Eye Classifier *(Completed)*
- **Training Pipeline ([ml/train_eye_cnn.ipynb](./ml/train_eye_cnn.ipynb)):** Transfer-learned **MobileNetV2** in PyTorch on the public **MRL Eye Dataset** using a leak-free **subject-grouped split** (`GroupShuffleSplit`), `AdamW`, cosine LR annealing, and `BCEWithLogitsLoss`.
- **Unseen-Subject Test Results:**
  - **Accuracy:** `97.03%` · **Precision:** `98.77%` · **Recall:** `95.39%` · **F1 Score:** `97.05%` · **ROC-AUC:** `0.9965`
- **Browser Deployment:** Exported to **INT8 quantized ONNX (`2.32 MB`)** and executed client-side via **`onnxruntime-web`** on padded `64×64` grayscale eye crops extracted from MediaPipe landmarks—feeding live open-eye probabilities directly into the PERCLOS & fatigue pipeline.

---

## Tech Stack
React 19 · TypeScript · Vite 6 · Tailwind CSS v4 · `@mediapipe/tasks-vision` · `onnxruntime-web` · PyTorch · Web Audio API · GitHub Actions

## Local Setup
```bash
npm install
npm run dev
```

## Disclaimer
Ocula is a wellness and portfolio prototype—not a certified medical diagnostic device.
