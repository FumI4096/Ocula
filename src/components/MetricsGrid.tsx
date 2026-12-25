import { Activity, Clock, Eye, Gauge, MoveVertical, Wind } from 'lucide-react'
import type { FatigueSnapshot } from '../types/fatigue'

interface MetricsGridProps {
  snapshot: FatigueSnapshot | null
  earThreshold: number
  isActive: boolean
}

export function MetricsGrid({
  snapshot,
  earThreshold,
  isActive,
}: MetricsGridProps) {
  const s = isActive ? snapshot : null

  const isCnn = Boolean(s && s.engineUsed === 'cnn-v2' && s.cnnOpenProb !== null)

  const cards = [
    isCnn && s && s.cnnOpenProb !== null
      ? {
          label: 'CNN Eye State',
          value: s.faceDetected
            ? `${Math.round(s.cnnOpenProb * 100)}% Open`
            : '--',
          sub: s.faceDetected
            ? `EAR ${s.avgEar.toFixed(2)} · ${s.cnnInferenceMs ?? 0} ms ONNX`
            : 'MobileNetV2 INT8 ONNX',
          highlight: s.eyesClosed ? ('rose' as const) : ('teal' as const),
          icon: Eye,
        }
      : {
          label: 'Eye Aspect Ratio',
          value: s && s.faceDetected ? s.avgEar.toFixed(3) : '--',
          sub:
            s && s.faceDetected
              ? `L ${s.leftEar.toFixed(2)} · R ${s.rightEar.toFixed(2)}`
              : `Cutoff < ${earThreshold.toFixed(2)}`,
          highlight: s?.eyesClosed ? ('rose' as const) : ('teal' as const),
          icon: Eye,
        },
    {
      label: 'PERCLOS (60s)',
      value: s ? `${s.perclos.toFixed(1)}%` : '--',
      sub:
        s && s.perclos >= 15
          ? 'Above 15% fatigue mark'
          : 'Healthy < 15%',
      highlight:
        s && s.perclos >= 30
          ? 'rose'
          : s && s.perclos >= 15
            ? 'amber'
            : 'teal',
      icon: Gauge,
    },
    {
      label: 'Blink Rate',
      value: s ? `${s.blinkRate}` : '--',
      sub: 'blinks / min (12–20)',
      highlight: s && s.blinkRate > 28 ? 'amber' : 'slate',
      icon: Activity,
    },
    {
      label: 'Avg Blink Duration',
      value: s && s.avgBlinkDurationMs > 0 ? `${s.avgBlinkDurationMs} ms` : '--',
      sub: 'Slow blink > 400 ms',
      highlight: s && s.avgBlinkDurationMs >= 400 ? 'amber' : 'slate',
      icon: Clock,
    },
    {
      label: 'Microsleeps / Yawns',
      value: s ? `${s.microsleepCount} / ${s.yawnCount}` : '--',
      sub: s?.yawning ? 'Yawn in progress' : 'Closures ≥ 1s / Yawns',
      highlight:
        s && (s.microsleepCount > 0 || s.yawning) ? 'rose' : 'slate',
      icon: Wind,
    },
    {
      label: 'Head Tilt (Pitch)',
      value:
        s && s.faceDetected
          ? `${s.headPitchDeg >= 0 ? '+' : ''}${s.headPitchDeg.toFixed(0)}°`
          : '--',
      sub: s?.headDrooping ? 'Downward droop' : 'Vs. baseline posture',
      highlight: s?.headDrooping ? 'amber' : 'slate',
      icon: MoveVertical,
    },
  ] as const

  const badgeColors = {
    teal: 'bg-teal-50 text-teal-700',
    amber: 'bg-amber-50 text-amber-700',
    rose: 'bg-rose-50 text-rose-700',
    slate: 'bg-slate-100 text-slate-600',
  }

  return (
    <section
      aria-label="Ocular telemetry metrics"
      className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-2"
    >
      {cards.map((card) => {
        const Icon = card.icon
        return (
          <div
            key={card.label}
            className="shadow-card min-w-0 rounded-2xl border border-slate-200/80 bg-white px-3.5 py-3 transition-colors hover:border-slate-300"
          >
            <div className="flex items-center justify-between gap-1.5">
              <span className="truncate text-xs font-medium text-slate-600">
                {card.label}
              </span>
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${
                  badgeColors[card.highlight]
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
              </span>
            </div>
            <p className="font-mono-tabular mt-1.5 text-lg font-semibold leading-tight text-slate-900">
              {card.value}
            </p>
            <p className="mt-0.5 truncate text-xs text-slate-500">{card.sub}</p>
          </div>
        )
      })}
    </section>
  )
}
