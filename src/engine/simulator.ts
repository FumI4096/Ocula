import type { DemoScenario, FatigueSnapshot } from '../types/fatigue'
import { scoreToLevel } from './LandmarkFatigueEngine'

/**
 * Generates realistic synthetic eye-fatigue telemetry for portfolio demos
 * when a viewer does not want to enable their webcam.
 */
export class FatigueSimulator {
  private startTime = performance.now()
  private microsleepCount = 0
  private yawnCount = 0
  private lastMicrosleepAt = 0
  private lastYawnAt = 0

  reset(): void {
    this.startTime = performance.now()
    this.microsleepCount = 0
    this.yawnCount = 0
    this.lastMicrosleepAt = 0
    this.lastYawnAt = 0
  }

  sample(scenario: DemoScenario, now: number): FatigueSnapshot {
    const elapsedSec = (now - this.startTime) / 1000

    let effectiveScenario: Exclude<DemoScenario, 'cycle'>
    if (scenario === 'cycle') {
      const phase = elapsedSec % 24
      if (phase < 8) effectiveScenario = 'alert'
      else if (phase < 16) effectiveScenario = 'drowsy'
      else effectiveScenario = 'fatigued'
    } else {
      effectiveScenario = scenario
    }

    const jitter = (Math.sin(now / 180) + Math.cos(now / 310)) * 0.008

    if (effectiveScenario === 'alert') {
      const isBlink = (elapsedSec % 3.8) < 0.18
      const avgEar = isBlink ? 0.12 : 0.305 + jitter
      return {
        timestamp: now,
        faceDetected: true,
        leftEar: avgEar,
        rightEar: avgEar + 0.004,
        avgEar,
        mar: 0.1 + Math.abs(jitter),
        headPitchDeg: 1.5 + Math.sin(elapsedSec * 0.7) * 2,
        eyesClosed: isBlink,
        eyesResting: false,
        expressionPaused: false,
        expressionLabel: null,
        eyelidDroopPct: 0,
        yawning: false,
        headDrooping: false,
        perclos: 6.2 + Math.sin(elapsedSec * 0.4) * 1.4,
        blinkRate: 16,
        avgBlinkDurationMs: 185,
        currentClosureMs: isBlink ? 160 : 0,
        microsleepCount: this.microsleepCount,
        yawnCount: this.yawnCount,
        fatigueScore: Math.round(14 + Math.sin(elapsedSec * 0.5) * 4),
        level: 'alert',
        engineUsed: 'landmark-v1',
        cnnOpenProb: null,
        cnnInferenceMs: null,
        activeSignals: [],
      }
    }

    if (effectiveScenario === 'drowsy') {
      const blinkPhase = elapsedSec % 2.9
      const isSlowBlink = blinkPhase < 0.52
      const avgEar = isSlowBlink ? 0.145 : 0.245 + jitter
      const yawning = (elapsedSec % 11) > 8.6
      if (yawning && now - this.lastYawnAt > 5000) {
        this.yawnCount += 1
        this.lastYawnAt = now
      }
      const score = Math.round(48 + Math.sin(elapsedSec * 0.6) * 7)
      return {
        timestamp: now,
        faceDetected: true,
        leftEar: avgEar,
        rightEar: avgEar - 0.005,
        avgEar,
        mar: yawning ? 0.64 : 0.16,
        headPitchDeg: 8.5 + Math.sin(elapsedSec * 0.6) * 3,
        eyesClosed: isSlowBlink,
        eyesResting: false,
        expressionPaused: false,
        expressionLabel: null,
        eyelidDroopPct: 12,
        yawning,
        headDrooping: false,
        perclos: 22.5 + Math.sin(elapsedSec * 0.5) * 2.5,
        blinkRate: 21,
        avgBlinkDurationMs: 460,
        currentClosureMs: isSlowBlink ? Math.round(blinkPhase * 1000) : 0,
        microsleepCount: this.microsleepCount,
        yawnCount: this.yawnCount,
        fatigueScore: score,
        level: scoreToLevel(score),
        engineUsed: 'landmark-v1',
        cnnOpenProb: null,
        cnnInferenceMs: null,
        activeSignals: [
          'Elevated PERCLOS (23%)',
          'Slow blinks (460 ms avg)',
          ...(yawning ? ['Yawning detected'] : []),
        ],
      }
    }

    // Fatigued scenario
    const closurePhase = elapsedSec % 3.2
    const isMicrosleep = closurePhase < 1.35
    const avgEar = isMicrosleep ? 0.115 : 0.215 + jitter
    if (isMicrosleep && closurePhase > 1.0 && now - this.lastMicrosleepAt > 3000) {
      this.microsleepCount += 1
      this.lastMicrosleepAt = now
    }
    const yawning = (elapsedSec % 9) > 6.8
    if (yawning && now - this.lastYawnAt > 5000) {
      this.yawnCount += 1
      this.lastYawnAt = now
    }
    const score = Math.round(79 + Math.sin(elapsedSec * 0.7) * 6)
    return {
      timestamp: now,
      faceDetected: true,
      leftEar: avgEar,
      rightEar: avgEar + 0.003,
      avgEar,
      mar: yawning ? 0.68 : 0.22,
      headPitchDeg: 17.5 + Math.sin(elapsedSec * 0.8) * 3,
      eyesClosed: isMicrosleep,
      eyesResting: false,
      expressionPaused: false,
      expressionLabel: null,
      eyelidDroopPct: 21,
      yawning,
      headDrooping: true,
      perclos: 38.4 + Math.sin(elapsedSec * 0.5) * 3.1,
      blinkRate: 26,
      avgBlinkDurationMs: 680,
      currentClosureMs: isMicrosleep ? Math.round(closurePhase * 1000) : 0,
      microsleepCount: this.microsleepCount,
      yawnCount: this.yawnCount,
      fatigueScore: score,
      level: scoreToLevel(score),
      engineUsed: 'landmark-v1',
      cnnOpenProb: null,
      cnnInferenceMs: null,
      activeSignals: [
        'Elevated PERCLOS (38%)',
        isMicrosleep ? 'Microsleep detected' : 'Slow blinks (680 ms avg)',
        'Head tilt / nodding',
        ...(yawning ? ['Yawning detected'] : []),
      ],
    }
  }
}
