export interface NormalizedLandmark {
  x: number
  y: number
  z: number
}

export type BlendshapeMap = Record<string, number>

export type FatigueLevel = 'alert' | 'drowsy' | 'fatigued'

export type EngineId = 'landmark-v1' | 'cnn-v2'

export type AppMode = 'idle' | 'calibrating' | 'monitoring' | 'demo'

export type DemoScenario = 'alert' | 'drowsy' | 'fatigued' | 'cycle'

export interface CalibrationProfile {
  baselineEar: number
  earClosedThreshold: number
  baselinePitchRatio: number
  isCalibrated: boolean
  calibratedAt?: number
}

export interface TelemetryPoint {
  timestamp: number
  ear: number
  perclos: number
  score: number
  eyesClosed: boolean
}

export interface CnnPrediction {
  leftOpenProb: number
  rightOpenProb: number
  avgOpenProb: number
  inferenceMs: number
}

export interface CnnModelMetadata {
  model: string
  dataset: string
  inputSize: number
  testAccuracy: number
  testPrecision: number
  testRecall: number
  testF1: number
  testRocAuc: number
  sizeMb: number
  trainedAt: string
}

export interface FatigueSnapshot {
  timestamp: number
  faceDetected: boolean
  leftEar: number
  rightEar: number
  avgEar: number
  mar: number
  headPitchDeg: number
  eyesClosed: boolean
  /** True when user appears to be intentionally resting eyes (upright, no prior fatigue) */
  eyesResting: boolean
  /** True when smiling or active non-fatigue expression pauses eye-closure scoring */
  expressionPaused: boolean
  expressionLabel: string | null
  /** % drop of resting open-eye EAR below calibrated baseline (0+) */
  eyelidDroopPct: number
  yawning: boolean
  headDrooping: boolean
  /** Percentage of frames eyes were closed over rolling window (0-100) */
  perclos: number
  /** Blinks per minute over rolling window */
  blinkRate: number
  /** Average blink duration in milliseconds */
  avgBlinkDurationMs: number
  /** Current continuous eye closure duration in ms */
  currentClosureMs: number
  /** Total microsleeps (>= 1000ms closure) in session */
  microsleepCount: number
  /** Total yawns detected in session */
  yawnCount: number
  /** Composite fatigue score (0-100) */
  fatigueScore: number
  level: FatigueLevel
  /** Active detection engine that produced this snapshot */
  engineUsed: EngineId
  /** Custom CNN open-eye probability (0-1) when running Stage 2 CNN */
  cnnOpenProb: number | null
  /** Last CNN inference latency in milliseconds */
  cnnInferenceMs: number | null
  /** Human-readable reasons contributing to the current score */
  activeSignals: string[]
}

export interface EngineMetadata {
  id: EngineId
  name: string
  stageLabel: string
  description: string
  available: boolean
}

export const DEFAULT_CALIBRATION: CalibrationProfile = {
  baselineEar: 0.28,
  earClosedThreshold: 0.21,
  baselinePitchRatio: 0.56,
  isCalibrated: false,
}
