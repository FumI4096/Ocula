import type { EngineMetadata } from '../types/fatigue'

/**
 * Stage 2 Roadmap Metadata:
 * Once we train our MobileNetV2 eye-state CNN on the MRL Eye Dataset and export it
 * to ONNX Runtime Web, this engine will crop each eye ROI using MediaPipe landmarks,
 * run CNN inference locally in the browser, and feed open/closed probabilities into
 * the same PERCLOS + fatigue pipeline.
 */
export const CNN_ENGINE_METADATA: EngineMetadata = {
  id: 'cnn-v2',
  name: 'Custom CNN Eye Classifier',
  stageLabel: 'Stage 2 · Planned',
  description:
    'MobileNetV2 transfer-learned CNN (ONNX Web) classifying cropped eye patches for robust detection with glasses & low light.',
  available: false,
}
