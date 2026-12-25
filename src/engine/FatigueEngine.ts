import type {
  BlendshapeMap,
  CalibrationProfile,
  CnnPrediction,
  EngineId,
  EngineMetadata,
  FatigueSnapshot,
  NormalizedLandmark,
} from '../types/fatigue'

/**
 * Pluggable interface for fatigue detection engines.
 *
 * Stage 1 uses landmark geometry (EAR/PERCLOS/MAR/Pitch).
 * Stage 2 feeds custom MobileNetV2 ONNX CNN eye-state probabilities into
 * the same temporal PERCLOS/blink/fatigue fusion pipeline.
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
    aspectRatio?: number,
    cnnPrediction?: CnnPrediction | null,
    engineId?: EngineId
  ): FatigueSnapshot
}
