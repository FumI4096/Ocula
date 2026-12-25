# Ocula — Real-Time Ocular Fatigue Detection

**Ocula** is a privacy-first, browser-based ocular fatigue monitoring and healthcare wellness intervention prototype. It analyzes live webcam frames **100% locally on-device**—no video is ever uploaded or stored remotely.

## Stage 1 Features (Implemented)
- **Clinical Landing Page & Single-Screen Cockpit Dashboard:** Seamless switch between **Home** and **Monitor**, with the webcam, live EAR timeline, Fatigue Index gauge, and `2×3` biometric KPI grid visible together on one screen.
- **478-Point Facial Landmark + 52 Blendshape Tracking** via `@mediapipe/tasks-vision` (WebGL with automatic CPU fallback).
- **5-Second Guided Personal Calibration:** Learns each user's open-eye baseline EAR and head posture (automatically trimming accidental blinks), with a *Skip / Use Defaults* option.
- **Temporal Multi-Signal Fatigue Engine (0–100):**
  - **EAR (Eye Aspect Ratio)** & dynamic-ceiling live timeline chart
  - **Floored 60s PERCLOS** (30s minimum denominator prevents early-session false spikes)
  - **Resting Eyelid Droop** (compares 15s open-eye average against personal baseline)
  - **Blink Rate, Slow Blink Duration & Repeated Microsleeps**
  - **Yawn Detection (MAR)** & **Head Tilt (Pitch)**
  - **Intentional Eye Rest (`Eyes Resting`):** Recognizes upright, smooth 4s+ closures without prior fatigue buildup and pauses the alarm
  - **Blendshape Smile Gating:** Uses MediaPipe `mouthSmile` and `cheekSquint` blendshapes to filter out Duchenne-smile eye-squint false positives
- **Non-Intrusive Healthcare Intervention UX:** Docked HUD alert bar inside the camera viewport (zero layout shift), 20-20-20 recovery prompts, and a toggleable gentle Web Audio chime.
- **Demo Simulation Mode:** Preview `Auto Cycle`, `Alert`, `Drowsy`, and `Fatigued` states without enabling a webcam.
- **Pluggable Engine Architecture:** Built around a `FatigueEngine` interface so Stage 2's custom-trained CNN drops right into the header toggle.

## Stage 2 Roadmap (Next)
- Train a lightweight **MobileNetV2 CNN** on the public **MRL Eye Dataset** (PyTorch / TensorFlow in Google Colab).
- Export to **ONNX Runtime Web** and plug into `src/engine/` for side-by-side comparison (*Landmark Geometry vs. Custom CNN*).

## Getting Started
```bash
npm install
npm run dev
```

## Disclaimer
Ocula is a wellness and fatigue awareness prototype and is not a certified medical diagnostic device.
