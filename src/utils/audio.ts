import type { FatigueLevel } from '../types/fatigue'

let audioCtx: AudioContext | null = null

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
  if (!Ctx) return null
  if (!audioCtx) {
    audioCtx = new Ctx()
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume()
  }
  return audioCtx
}

/**
 * Plays a gentle, non-startling clinical chime using the Web Audio API.
 * Uses a soft two-tone sine wave with smooth attack/release envelope.
 */
export function playGentleChime(level: FatigueLevel): void {
  const ctx = getAudioContext()
  if (!ctx) return

  const now = ctx.currentTime
  const notes = level === 'fatigued' ? [523.25, 659.25, 587.33] : [440, 523.25]

  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq, now + idx * 0.16)

    const start = now + idx * 0.16
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(0.09, start + 0.04)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.42)

    osc.connect(gain)
    gain.connect(ctx.destination)

    osc.start(start)
    osc.stop(start + 0.45)
  })
}
