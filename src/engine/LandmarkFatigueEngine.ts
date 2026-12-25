import {
  DEFAULT_CALIBRATION,
  type BlendshapeMap,
  type CalibrationProfile,
  type CnnPrediction,
  type EngineId,
  type EngineMetadata,
  type FatigueLevel,
  type FatigueSnapshot,
  type NormalizedLandmark,
} from '../types/fatigue'
import type { FatigueEngine } from './FatigueEngine'
import {
  LEFT_EYE_INDICES,
  RIGHT_EYE_INDICES,
  computeEyeAspectRatio,
  computeHeadPitchRatio,
  computeMouthAspectRatio,
  pitchRatioToDegrees,
} from './landmarks'

interface FrameSample {
  timestamp: number
  dtMs: number
  eyesClosed: boolean
  resting: boolean
}

interface OpenEarSample {
  timestamp: number
  ear: number
}

interface BlinkEvent {
  timestamp: number
  durationMs: number
}

const ROLLING_WINDOW_MS = 60_000 // 60s rolling window for PERCLOS & blink rate
const PERCLOS_MIN_DENOMINATOR_MS = 30_000 // Prevents early-session 2s closures from spiking PERCLOS
const OPEN_EAR_WINDOW_MS = 15_000 // 15s rolling average for resting eyelid droop
const MICROSLEEP_WINDOW_MS = 90_000 // Track repeated microsleeps over last 90s
const MICROSLEEP_THRESHOLD_MS = 950
const RESTING_CLOSURE_THRESHOLD_MS = 4_000
const SLOW_BLINK_THRESHOLD_MS = 400
const MIN_BLINKS_FOR_DURATION_SIGNAL = 3
const MIN_BLINK_MS = 70
const MAX_BLINK_MS = 3_500
const YAWN_MAR_THRESHOLD = 0.56
const YAWN_MIN_DURATION_MS = 1_100
const YAWN_COOLDOWN_MS = 3_000
const HEAD_DROOP_DEG_THRESHOLD = 14
const HEAD_DROOP_MIN_DURATION_MS = 1_500

export class LandmarkFatigueEngine implements FatigueEngine {
  readonly metadata: EngineMetadata = {
    id: 'landmark-v1',
    name: 'Landmark Geometry Engine',
    stageLabel: 'Stage 1 · Active',
    description:
      'Temporal multi-signal fusion combining calibrated EAR, floored 60s PERCLOS, eyelid droop, repeated blink dynamics, MAR yawns, and head pitch.',
    available: true,
  }

  private calibration: CalibrationProfile = { ...DEFAULT_CALIBRATION }
  private frameSamples: FrameSample[] = []
  private openEarSamples: OpenEarSample[] = []
  private blinkEvents: BlinkEvent[] = []
  private recentMicrosleeps: number[] = []
  private lastFrameTimestamp: number | null = null

  // Exponential smoothing for stable readings
  private smoothedEar: number | null = null
  private smoothedMar: number | null = null
  private smoothedPitchDeg: number | null = null

  // Closure / blink / intentional rest tracking
  private closureStartMs: number | null = null
  private scoreAtClosureStart = 0
  private microsleepTriggeredForClosure = false
  private microsleepCount = 0
  private isRestingClosure = false

  // Yawn tracking
  private yawnStartMs: number | null = null
  private lastYawnRecordedMs = 0
  private yawnTimestamps: number[] = []
  private yawnCount = 0

  // Head droop tracking
  private headDroopStartMs: number | null = null

  // Smoothed composite fatigue score
  private smoothedScore = 0

  setCalibration(profile: CalibrationProfile): void {
    this.calibration = { ...profile }
  }

  getCalibration(): CalibrationProfile {
    return { ...this.calibration }
  }

  reset(): void {
    this.frameSamples = []
    this.openEarSamples = []
    this.blinkEvents = []
    this.recentMicrosleeps = []
    this.lastFrameTimestamp = null
    this.smoothedEar = null
    this.smoothedMar = null
    this.smoothedPitchDeg = null
    this.closureStartMs = null
    this.scoreAtClosureStart = 0
    this.microsleepTriggeredForClosure = false
    this.microsleepCount = 0
    this.isRestingClosure = false
    this.yawnStartMs = null
    this.lastYawnRecordedMs = 0
    this.yawnTimestamps = []
    this.yawnCount = 0
    this.headDroopStartMs = null
    this.smoothedScore = 0
  }

  processFrame(
    landmarks: NormalizedLandmark[] | null,
    timestamp: number,
    blendshapes?: BlendshapeMap | null,
    aspectRatio = 1,
    cnnPrediction?: CnnPrediction | null,
    engineId: EngineId = 'landmark-v1'
  ): FatigueSnapshot {
    this.pruneOldEvents(timestamp)

    const dtMs =
      this.lastFrameTimestamp === null
        ? 33
        : Math.min(200, Math.max(0, timestamp - this.lastFrameTimestamp))
    this.lastFrameTimestamp = timestamp

    if (!landmarks || landmarks.length < 468) {
      this.closureStartMs = null
      this.isRestingClosure = false
      this.yawnStartMs = null
      this.headDroopStartMs = null
      return this.buildNoFaceSnapshot(timestamp)
    }

    const leftEar = computeEyeAspectRatio(
      landmarks,
      LEFT_EYE_INDICES,
      aspectRatio
    )
    const rightEar = computeEyeAspectRatio(
      landmarks,
      RIGHT_EYE_INDICES,
      aspectRatio
    )
    const rawAvgEar = (leftEar + rightEar) / 2
    const rawMar = computeMouthAspectRatio(landmarks, aspectRatio)
    const pitchRatio = computeHeadPitchRatio(landmarks)
    const rawPitchDeg = pitchRatioToDegrees(
      pitchRatio,
      this.calibration.baselinePitchRatio
    )

    // Light EMA smoothing to filter webcam jitter without hiding blinks
    const earAlpha = 0.45
    const marAlpha = 0.35
    const pitchAlpha = 0.25

    this.smoothedEar =
      this.smoothedEar === null
        ? rawAvgEar
        : earAlpha * rawAvgEar + (1 - earAlpha) * this.smoothedEar

    this.smoothedMar =
      this.smoothedMar === null
        ? rawMar
        : marAlpha * rawMar + (1 - marAlpha) * this.smoothedMar

    this.smoothedPitchDeg =
      this.smoothedPitchDeg === null
        ? rawPitchDeg
        : pitchAlpha * rawPitchDeg + (1 - pitchAlpha) * this.smoothedPitchDeg

    const avgEar = this.smoothedEar
    const mar = this.smoothedMar
    const headPitchDeg = this.smoothedPitchDeg

    // 0. Blendshape expression gating (prevents smiling / scrunching from triggering false fatigue)
    const expressionLabel = detectActiveExpression(blendshapes)
    const expressionPaused = expressionLabel !== null

    // 1. Yawn detection (skip if user is smiling/laughing widely)
    let yawning = false
    if (!expressionPaused && mar >= YAWN_MAR_THRESHOLD) {
      if (this.yawnStartMs === null) {
        this.yawnStartMs = timestamp
      }
      if (timestamp - this.yawnStartMs >= YAWN_MIN_DURATION_MS) {
        yawning = true
        if (timestamp - this.lastYawnRecordedMs >= YAWN_COOLDOWN_MS) {
          this.yawnCount += 1
          this.yawnTimestamps.push(timestamp)
          this.lastYawnRecordedMs = timestamp
        }
      }
    } else {
      this.yawnStartMs = null
    }

    // 2. Head droop detection (sustained downward tilt)
    let headDrooping = false
    if (headPitchDeg >= HEAD_DROOP_DEG_THRESHOLD) {
      if (this.headDroopStartMs === null) {
        this.headDroopStartMs = timestamp
      }
      if (timestamp - this.headDroopStartMs >= HEAD_DROOP_MIN_DURATION_MS) {
        headDrooping = true
      }
    } else {
      this.headDroopStartMs = null
    }

    // 3. Eye closure, resting-eye detection, and blink / microsleep tracking
    // In Stage 2 CNN mode, use the trained MobileNetV2 open-eye probability (< 0.45 = closed)
    const usingCnn = engineId === 'cnn-v2' && cnnPrediction != null
    const rawEyesClosed = usingCnn
      ? cnnPrediction.avgOpenProb < 0.45
      : avgEar < this.calibration.earClosedThreshold
    const eyesClosed = expressionPaused ? false : rawEyesClosed
    let currentClosureMs = 0

    if (expressionPaused) {
      // Cancel any in-progress closure so smile-squinting never logs a slow blink or microsleep
      this.closureStartMs = null
      this.microsleepTriggeredForClosure = false
      this.isRestingClosure = false
    } else if (!eyesClosed) {
      // Collect open-eye EAR for resting eyelid droop trend (only during neutral expressions)
      this.openEarSamples.push({ timestamp, ear: avgEar })
    }

    const eyelidDroopPct = this.computeEyelidDroopPct()
    const recentYawns = this.yawnTimestamps.length

    if (eyesClosed) {
      if (this.closureStartMs === null) {
        this.closureStartMs = timestamp
        this.scoreAtClosureStart = this.smoothedScore
        this.microsleepTriggeredForClosure = false
        this.isRestingClosure = false
      }
      currentClosureMs = timestamp - this.closureStartMs

      // Detect intentional eye rest: eyes smoothly closed >= 4s while upright
      // and without prior fatigue buildup (alert baseline, no yawns/droop)
      const hadPriorFatigue =
        this.scoreAtClosureStart >= 35 ||
        recentYawns > 0 ||
        eyelidDroopPct >= 12 ||
        this.recentMicrosleeps.length >= 2

      if (
        !this.isRestingClosure &&
        currentClosureMs >= RESTING_CLOSURE_THRESHOLD_MS &&
        !headDrooping &&
        !hadPriorFatigue
      ) {
        this.isRestingClosure = true
        // Retroactively mark this continuous closure as intentional rest
        // so resting your eyes doesn't inflate PERCLOS or microsleep count
        for (let i = this.frameSamples.length - 1; i >= 0; i--) {
          if (this.frameSamples[i].timestamp < this.closureStartMs) break
          this.frameSamples[i].resting = true
        }
        if (this.microsleepTriggeredForClosure) {
          this.microsleepCount = Math.max(0, this.microsleepCount - 1)
          this.recentMicrosleeps.pop()
          this.microsleepTriggeredForClosure = false
        }
      }

      // If head starts drooping while eyes are closed, cancel intentional rest
      if (this.isRestingClosure && headDrooping) {
        this.isRestingClosure = false
      }

      if (
        !this.isRestingClosure &&
        currentClosureMs >= MICROSLEEP_THRESHOLD_MS &&
        !this.microsleepTriggeredForClosure
      ) {
        this.microsleepCount += 1
        this.recentMicrosleeps.push(timestamp)
        this.microsleepTriggeredForClosure = true
      }
    } else if (this.closureStartMs !== null) {
      const duration = timestamp - this.closureStartMs
      if (
        !this.isRestingClosure &&
        duration >= MIN_BLINK_MS &&
        duration <= MAX_BLINK_MS
      ) {
        this.blinkEvents.push({ timestamp, durationMs: duration })
      }
      this.closureStartMs = null
      this.microsleepTriggeredForClosure = false
      this.isRestingClosure = false
    }

    this.frameSamples.push({
      timestamp,
      dtMs,
      eyesClosed,
      resting: this.isRestingClosure,
    })

    // 4. Rolling window metrics
    const perclos = this.computePerclos(timestamp)
    const blinkRate = this.computeBlinkRate(timestamp)
    const avgBlinkDurationMs = this.computeAvgBlinkDuration()

    // 5. Temporal multi-signal fatigue score (0-100)
    const { rawScore, activeSignals } = this.computeFatigueScore({
      perclos,
      eyelidDroopPct,
      currentClosureMs,
      isRestingClosure: this.isRestingClosure,
      avgBlinkDurationMs,
      blinkCount: this.blinkEvents.length,
      blinkRate,
      recentMicrosleepCount: this.recentMicrosleeps.length,
      recentYawns,
      yawning,
      headDrooping,
    })

    // Smooth score rise/decay; during intentional eye rest or active expression gently hold
    const scoreAlpha =
      this.isRestingClosure || expressionPaused
        ? 0.04
        : rawScore > this.smoothedScore
          ? 0.16
          : 0.08
    const targetScore = expressionPaused
      ? Math.min(this.smoothedScore, rawScore)
      : rawScore
    this.smoothedScore =
      scoreAlpha * targetScore + (1 - scoreAlpha) * this.smoothedScore

    const fatigueScore = Math.round(
      Math.max(0, Math.min(100, this.smoothedScore))
    )
    const level = this.isRestingClosure ? 'alert' : scoreToLevel(fatigueScore)

    return {
      timestamp,
      faceDetected: true,
      leftEar,
      rightEar,
      avgEar,
      mar,
      headPitchDeg,
      eyesClosed,
      eyesResting: this.isRestingClosure,
      expressionPaused,
      expressionLabel,
      eyelidDroopPct,
      yawning,
      headDrooping,
      perclos,
      blinkRate,
      avgBlinkDurationMs,
      currentClosureMs,
      microsleepCount: this.microsleepCount,
      yawnCount: this.yawnCount,
      fatigueScore,
      level,
      engineUsed: usingCnn ? 'cnn-v2' : 'landmark-v1',
      cnnOpenProb: usingCnn ? cnnPrediction.avgOpenProb : null,
      cnnInferenceMs: usingCnn ? cnnPrediction.inferenceMs : null,
      activeSignals,
    }
  }

  private pruneOldEvents(now: number): void {
    const cutoff = now - ROLLING_WINDOW_MS
    while (this.frameSamples.length > 0 && this.frameSamples[0].timestamp < cutoff) {
      this.frameSamples.shift()
    }
    while (this.blinkEvents.length > 0 && this.blinkEvents[0].timestamp < cutoff) {
      this.blinkEvents.shift()
    }
    const openCutoff = now - OPEN_EAR_WINDOW_MS
    while (
      this.openEarSamples.length > 0 &&
      this.openEarSamples[0].timestamp < openCutoff
    ) {
      this.openEarSamples.shift()
    }
    const microsleepCutoff = now - MICROSLEEP_WINDOW_MS
    while (
      this.recentMicrosleeps.length > 0 &&
      this.recentMicrosleeps[0] < microsleepCutoff
    ) {
      this.recentMicrosleeps.shift()
    }
    const yawnCutoff = now - 120_000
    while (this.yawnTimestamps.length > 0 && this.yawnTimestamps[0] < yawnCutoff) {
      this.yawnTimestamps.shift()
    }
  }

  /**
   * Time-weighted PERCLOS floored to at least 30 seconds so closing your eyes
   * briefly right after starting a session never spikes PERCLOS to 40-50%.
   */
  private computePerclos(now: number): number {
    if (this.frameSamples.length === 0) return 0
    let closedMs = 0
    for (const s of this.frameSamples) {
      if (s.eyesClosed && !s.resting) {
        closedMs += s.dtMs
      }
    }
    const windowSpanMs = now - this.frameSamples[0].timestamp
    const denominatorMs = Math.min(
      ROLLING_WINDOW_MS,
      Math.max(PERCLOS_MIN_DENOMINATOR_MS, windowSpanMs)
    )
    return Math.min(100, (closedMs / denominatorMs) * 100)
  }

  /**
   * Computes how much the user's resting open-eye EAR has drooped compared
   * to their calibrated open-eye baseline.
   */
  private computeEyelidDroopPct(): number {
    if (this.openEarSamples.length < 30 || this.calibration.baselineEar <= 0) {
      return 0
    }
    const sum = this.openEarSamples.reduce((acc, s) => acc + s.ear, 0)
    const meanOpenEar = sum / this.openEarSamples.length
    const dropPct =
      ((this.calibration.baselineEar - meanOpenEar) /
        this.calibration.baselineEar) *
      100
    return Math.max(0, Math.round(dropPct))
  }

  private computeBlinkRate(now: number): number {
    if (this.frameSamples.length < 2) return 0
    const elapsedMs = Math.max(
      20_000,
      now - this.frameSamples[0].timestamp
    )
    const minutes = Math.min(ROLLING_WINDOW_MS, elapsedMs) / 60_000
    return Math.round(this.blinkEvents.length / minutes)
  }

  private computeAvgBlinkDuration(): number {
    if (this.blinkEvents.length === 0) return 0
    const total = this.blinkEvents.reduce((acc, b) => acc + b.durationMs, 0)
    return Math.round(total / this.blinkEvents.length)
  }

  private computeFatigueScore(input: {
    perclos: number
    eyelidDroopPct: number
    currentClosureMs: number
    isRestingClosure: boolean
    avgBlinkDurationMs: number
    blinkCount: number
    blinkRate: number
    recentMicrosleepCount: number
    recentYawns: number
    yawning: boolean
    headDrooping: boolean
  }): { rawScore: number; activeSignals: string[] } {
    if (input.isRestingClosure) {
      return {
        rawScore: Math.min(20, this.scoreAtClosureStart),
        activeSignals: ['Intentional eye rest (upright, no prior fatigue)'],
      }
    }

    const activeSignals: string[] = []
    let signalCategories = 0
    let score = 0

    // 1. Sustained PERCLOS (floored 30-60s window, up to 40 pts)
    if (input.perclos >= 8) {
      const perclosPts = Math.min(40, ((input.perclos - 8) / 24) * 40)
      score += perclosPts
      if (input.perclos >= 14) {
        signalCategories += 1
        activeSignals.push(`Elevated PERCLOS (${input.perclos.toFixed(0)}%)`)
      }
    }

    // 2. Resting open-eyelid droop vs personal baseline (up to 25 pts)
    if (input.eyelidDroopPct >= 10) {
      const droopPts = Math.min(25, ((input.eyelidDroopPct - 8) / 16) * 25)
      score += droopPts
      signalCategories += 1
      activeSignals.push(`Heavy eyelids (-${input.eyelidDroopPct}% vs baseline)`)
    }

    // 3. Repeated slow blinks (requires >= 3 blinks so one long blink doesn't trigger)
    if (
      input.blinkCount >= MIN_BLINKS_FOR_DURATION_SIGNAL &&
      input.avgBlinkDurationMs >= SLOW_BLINK_THRESHOLD_MS
    ) {
      score += Math.min(24, ((input.avgBlinkDurationMs - 340) / 320) * 24)
      signalCategories += 1
      activeSignals.push(`Slow blinks (${input.avgBlinkDurationMs} ms avg)`)
    }

    // 4. Yawning (up to 22 pts)
    if (input.yawning) {
      score += 20
      signalCategories += 1
      activeSignals.push('Yawning detected')
    } else if (input.recentYawns >= 2) {
      score += Math.min(22, input.recentYawns * 8)
      signalCategories += 1
      activeSignals.push(`Frequent yawning (${input.recentYawns} recent)`)
    }

    // 5. Head droop / nodding (up to 20 pts; stronger if paired with closed eyes)
    if (input.headDrooping) {
      score += input.currentClosureMs >= 500 ? 26 : 18
      signalCategories += 1
      activeSignals.push('Head tilt / nodding')
    }

    // 6. Microsleep / prolonged closure — weighted by pattern, not a single isolated close!
    if (input.recentMicrosleepCount >= 2) {
      score += Math.min(35, 18 + (input.recentMicrosleepCount - 1) * 10)
      signalCategories += 1
      activeSignals.push(
        `Repeated microsleeps (${input.recentMicrosleepCount} in 90s)`
      )
    } else if (input.currentClosureMs >= MICROSLEEP_THRESHOLD_MS) {
      // Single isolated closure: gentle nudge unless corroborated by another cue
      if (signalCategories >= 1) {
        score += 22
        signalCategories += 1
        activeSignals.push('Microsleep with fatigue cues')
      } else {
        score += 14
        activeSignals.push('Eyes closed (monitoring pattern)')
      }
    }

    // 7. Rapid blinking (up to 10 pts)
    if (input.blinkRate > 28) {
      score += 10
      activeSignals.push(`Rapid blinking (${input.blinkRate}/min)`)
    }

    // Multi-signal anti-false-positive guard:
    // A single isolated cue (unless PERCLOS >= 25% or >= 2 microsleeps) caps at mild Drowsy (45),
    // preventing false "Fatigued" alarms from one brief action.
    const hasSevereTemporalPattern =
      input.perclos >= 25 || input.recentMicrosleepCount >= 2
    if (signalCategories <= 1 && !hasSevereTemporalPattern) {
      score = Math.min(score, 45)
    }

    return { rawScore: Math.min(100, score), activeSignals }
  }

  private buildNoFaceSnapshot(timestamp: number): FatigueSnapshot {
    return {
      timestamp,
      faceDetected: false,
      leftEar: 0,
      rightEar: 0,
      avgEar: 0,
      mar: 0,
      headPitchDeg: 0,
      eyesClosed: false,
      eyesResting: false,
      expressionPaused: false,
      expressionLabel: null,
      eyelidDroopPct: this.computeEyelidDroopPct(),
      yawning: false,
      headDrooping: false,
      perclos: this.computePerclos(timestamp),
      blinkRate: this.computeBlinkRate(timestamp),
      avgBlinkDurationMs: this.computeAvgBlinkDuration(),
      currentClosureMs: 0,
      microsleepCount: this.microsleepCount,
      yawnCount: this.yawnCount,
      fatigueScore: Math.round(this.smoothedScore),
      level: scoreToLevel(this.smoothedScore),
      engineUsed: 'landmark-v1',
      cnnOpenProb: null,
      cnnInferenceMs: null,
      activeSignals: [],
    }
  }
}

export function scoreToLevel(score: number): FatigueLevel {
  if (score >= 65) return 'fatigued'
  if (score >= 35) return 'drowsy'
  return 'alert'
}

/**
 * Detects genuine smiling / laughing (Duchenne smile) via MediaPipe ARKit
 * blendshapes so cheek-lifting eye squints don't cause false fatigue alerts.
 * Avoids low-threshold frown/pucker checks that can fire on a neutral resting face.
 */
function detectActiveExpression(
  blendshapes?: BlendshapeMap | null
): string | null {
  if (!blendshapes) return null

  const smile =
    ((blendshapes.mouthSmileLeft ?? 0) + (blendshapes.mouthSmileRight ?? 0)) / 2
  const cheekSquint =
    ((blendshapes.cheekSquintLeft ?? 0) + (blendshapes.cheekSquintRight ?? 0)) /
    2

  // Only pause on a clear smile or smile + cheek squint (which lifts lower eyelids)
  if (smile >= 0.52 || (smile >= 0.32 && cheekSquint >= 0.35)) {
    return 'Smiling'
  }

  return null
}
