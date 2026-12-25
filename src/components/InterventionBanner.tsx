import { AlertTriangle, Coffee, Eye, Volume2, VolumeX, X } from 'lucide-react'
import type { FatigueLevel } from '../types/fatigue'

interface InterventionBannerProps {
  level: FatigueLevel
  activeSignals: string[]
  chimeEnabled: boolean
  onToggleChime: () => void
  onDismiss: () => void
}

const RECOVERY_TIPS: Record<
  Exclude<FatigueLevel, 'alert'>,
  { title: string; action: string }
> = {
  drowsy: {
    title: 'Early Drowsiness — Pause for a 20s Eye Reset',
    action: 'Look 20 ft away for 20 seconds and blink slowly.',
  },
  fatigued: {
    title: 'High Fatigue — Take a 3–5 Min Screen Break',
    action: 'Step away from the screen, hydrate, and rest your eyes.',
  },
}

/**
 * Compact HUD alert card docked cleanly at the bottom of the camera viewport
 * so it never shifts the layout and never covers any KPI card, gauge, or timeline.
 */
export function InterventionBanner({
  level,
  chimeEnabled,
  onToggleChime,
  onDismiss,
}: InterventionBannerProps) {
  if (level === 'alert') return null

  const isFatigued = level === 'fatigued'
  const copy = RECOVERY_TIPS[level]

  return (
    <aside
      role="alert"
      aria-live="polite"
      className={`rounded-xl border px-3.5 py-2.5 backdrop-blur-md transition-colors ${
        isFatigued
          ? 'shadow-rose-soft border-rose-200/90 bg-rose-50/95 text-rose-950'
          : 'shadow-amber-soft border-amber-200/90 bg-amber-50/95 text-amber-950'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <div
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
              isFatigued
                ? 'bg-rose-100 text-rose-700'
                : 'bg-amber-100 text-amber-700'
            }`}
          >
            {isFatigued ? (
              <AlertTriangle className="h-4 w-4" />
            ) : (
              <Coffee className="h-4 w-4" />
            )}
          </div>

          <div className="min-w-0">
            <h2 className="text-xs font-semibold leading-tight">{copy.title}</h2>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-slate-700">
              <Eye className="h-3.5 w-3.5 shrink-0 text-teal-600" />
              <span className="truncate">{copy.action}</span>
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleChime}
            className="focus-ring inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-slate-900/10 bg-white/90 px-2 py-1 text-xs font-medium text-slate-800 transition-colors hover:bg-white"
            title={chimeEnabled ? 'Mute gentle chime' : 'Enable gentle chime'}
          >
            {chimeEnabled ? (
              <>
                <Volume2 className="h-3 w-3 shrink-0 text-teal-600" />
                <span>Chime On</span>
              </>
            ) : (
              <>
                <VolumeX className="h-3 w-3 shrink-0 text-slate-500" />
                <span>Muted</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onDismiss}
            className={`focus-ring rounded-lg p-1 transition-colors ${
              isFatigued
                ? 'text-rose-700 hover:bg-rose-100 hover:text-rose-950'
                : 'text-amber-800 hover:bg-amber-100 hover:text-amber-950'
            }`}
            aria-label="Dismiss alert"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </aside>
  )
}
