import { CheckCircle2, Crosshair, ShieldAlert } from 'lucide-react'
import type { CalibrationProfile, FatigueSnapshot } from '../types/fatigue'

interface FatigueGaugeProps {
  snapshot: FatigueSnapshot | null
  calibration: CalibrationProfile
  isActive: boolean
}

const LEVEL_CONFIG = {
  alert: {
    label: 'Alert',
    badgeClass: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    strokeColor: '#0d9488',
    summary: 'Eye openness and blink rhythm look healthy and steady.',
  },
  drowsy: {
    label: 'Drowsy',
    badgeClass: 'bg-amber-50 text-amber-800 ring-amber-600/20',
    strokeColor: '#d97706',
    summary: 'Early fatigue cues detected. Try a 20-second visual break.',
  },
  fatigued: {
    label: 'Fatigued',
    badgeClass: 'bg-rose-50 text-rose-700 ring-rose-600/20',
    strokeColor: '#e11d48',
    summary: 'High ocular fatigue detected. Step away for a short rest.',
  },
} as const

export function FatigueGauge({
  snapshot,
  calibration,
  isActive,
}: FatigueGaugeProps) {
  const score = isActive && snapshot ? snapshot.fatigueScore : 0
  const isResting = isActive && Boolean(snapshot?.eyesResting)
  const level = isActive && snapshot ? snapshot.level : 'alert'
  const config = LEVEL_CONFIG[level]

  // Semicircle arc math (radius = 84, length = pi * 84 ≈ 263.89)
  const radius = 84
  const arcLength = Math.PI * radius
  const dashOffset = arcLength * (1 - score / 100)

  return (
    <section className="shadow-card flex min-w-0 flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-slate-900">
            Fatigue Index
          </h2>
          <p className="text-xs text-slate-500">
            Composite ocular &amp; posture score
          </p>
        </div>
        <span
          className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${
            !isActive
              ? 'bg-slate-100 text-slate-600 ring-slate-300/60'
              : isResting
                ? 'bg-teal-50 text-teal-700 ring-teal-600/20'
                : config.badgeClass
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              !isActive
                ? 'bg-slate-400'
                : isResting
                  ? 'bg-teal-500'
                  : level === 'alert'
                    ? 'bg-emerald-500'
                    : level === 'drowsy'
                      ? 'bg-amber-500'
                      : 'bg-rose-500'
            }`}
          />
          {!isActive ? 'Standby' : isResting ? 'Eyes Resting' : config.label}
        </span>
      </div>

      {/* Compact Semicircular Gauge */}
      <div className="my-2.5 flex flex-col items-center">
        <div className="relative h-24 w-44">
          <svg viewBox="0 0 200 112" className="h-full w-full overflow-visible">
            <path
              d="M 16 100 A 84 84 0 0 1 184 100"
              fill="none"
              stroke="#e2e8f0"
              strokeWidth="14"
              strokeLinecap="round"
            />
            <path
              d="M 16 100 A 84 84 0 0 1 184 100"
              fill="none"
              stroke={isActive ? config.strokeColor : '#cbd5e1'}
              strokeWidth="14"
              strokeLinecap="round"
              strokeDasharray={arcLength}
              strokeDashoffset={dashOffset}
              style={{
                transition: 'stroke-dashoffset 220ms ease, stroke 220ms ease',
              }}
            />
          </svg>
          <div className="absolute inset-x-0 bottom-0 flex flex-col items-center">
            <span className="font-mono-tabular text-3xl font-bold tracking-tight text-slate-900">
              {isActive ? score : '--'}
            </span>
            <span className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
              out of 100
            </span>
          </div>
        </div>
        <p className="mt-1.5 text-center text-xs leading-snug text-slate-600">
          {!isActive
            ? 'Start live monitoring or Demo Mode to score fatigue.'
            : isResting
              ? 'Intentional eye rest detected — fatigue alarm paused.'
              : config.summary}
        </p>
      </div>

      {/* Active Signals + Calibration Baseline */}
      <div className="space-y-2 border-t border-slate-100 pt-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-slate-600">Active Triggers</span>
          {isActive && snapshot?.activeSignals.length === 0 && (
            <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              None
            </span>
          )}
        </div>

        {isActive && snapshot && snapshot.activeSignals.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {snapshot.activeSignals.map((sig) => (
              <span
                key={sig}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700"
              >
                <ShieldAlert className="h-3 w-3 shrink-0 text-amber-600" />
                <span>{sig}</span>
              </span>
            ))}
          </div>
        ) : (
          <div className="rounded-xl bg-slate-50 px-3 py-1.5 text-xs text-slate-600">
            {isActive
              ? 'All monitored ocular & posture signals are normal.'
              : 'Awaiting session start.'}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-xl bg-teal-50/70 px-3 py-1.5 text-xs text-teal-900">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <Crosshair className="h-3.5 w-3.5 shrink-0 text-teal-600" />
            <span>
              {calibration.isCalibrated ? 'Personal Baseline' : 'Default Baseline'}
            </span>
          </span>
          <span className="font-mono-tabular font-medium text-teal-800">
            EAR {calibration.baselineEar.toFixed(2)} · Cutoff{' '}
            {calibration.earClosedThreshold.toFixed(2)}
          </span>
        </div>
      </div>
    </section>
  )
}
