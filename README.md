# Ocula — Real-Time Ocular Fatigue Detection

**Ocula** is a privacy-first, browser-based ocular fatigue monitor and wellness intervention prototype. All computer vision runs **100% locally on-device**—no video is ever uploaded or stored remotely.

**Live Demo:** https://fumi4096.github.io/Ocula/ *(includes a webcam-free **Demo Mode**)*

---

## Roadmap

Built behind a pluggable `FatigueEngine` interface so **Phase 1** and **Phase 2** can be benchmarked side-by-side live in the browser.

### Phase 1 — Landmark Geometry & Multi-Signal Engine *(Completed)*
- **Vision Backbone:** Google **MediaPipe Face Landmarker** (`float16`, BlazeFace + 478-point Face Mesh + 52 ARKit Blendshapes) running via WebGL/WASM.
- **Personal Calibration:** 5-second guided baseline capture (trimmed mean ignores blinks; cutoff at `0.74 × baseline EAR`).
- **Biometric Signals (`0–100` Fatigue Index):** Eye Aspect Ratio (**EAR**) with auto-scaling live timeline, floored **60s PERCLOS**, resting **eyelid droop**, **blink rate/duration**, **microsleeps**, **yawning (MAR)**, and **head pitch**.
- **False-Positive Defenses:** Blendshape **Duchenne smile gating**, intentional **`Eyes Resting`** pause (`≥ 4s` upright closure without prior fatigue), and a **multi-signal guard** against single-cue spikes.
- **UX & CI/CD:** Clinical **Home** + single-screen **Monitor** cockpit, zero-shift HUD alerts (20-20-20 recovery tips + gentle Web Audio chime), and **GitHub Actions → GitHub Pages** deployment.

### Phase 2 — Custom CNN Eye Classifier *(Planned)*
- **Dataset & Training:** Transfer-learn a lightweight **MobileNetV2 CNN** on the public **MRL Eye Dataset** (80k+ open/closed eye patches) with Accuracy/Precision/Recall/F1 evaluation.
- **Browser Inference:** Export to **ONNX Runtime Web** and crop eye ROIs from MediaPipe landmarks for local client-side inference.
- **Live Comparison:** Activate the **Custom CNN (Stage 2)** header toggle to compare geometric landmarks vs. deep learning under glasses and dim lighting.

---

## Tech Stack
React 19 · TypeScript · Vite 6 · Tailwind CSS v4 · `@mediapipe/tasks-vision` · Web Audio API · GitHub Actions

## Local Setup
```bash
npm install
npm run dev
```

## Disclaimer
Ocula is a wellness and portfolio prototype—not a certified medical diagnostic device.
