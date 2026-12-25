import type {
  BlendshapeMap,
  CalibrationProfile,
  EngineMetadata,
  FatigueSnapshot,
  NormalizedLandmark,
} from '../types/fatigue'

/**
 * Pluggable interface for fatigue detection engines.
 *
 * Stage 1 uses `LandmarkFatigueEngine` (MediaPipe facial landmarks + EAR/PERCLOS/MAR/Pitch).
 * Stage 2 will implement this same interface with a custom-trained CNN eye classifier
 * (exported to ONNX / TensorFlow.js) so the UI can switch engines live.
 */
export interface FatigueEngine {
  readonly metadata: EngineMetadata
  setCalibration(profile: CalibrationProfile): void
  getCalibration(): CalibrationProfile
  reset(): void
  processFrame(
    landmarks: NormalizedLandmark[] | null,
    timestamp: number,
    blendshapes?: BlendshapeMap | null,
    aspectRatio?: number
  ): FatigueSnapshot
}
