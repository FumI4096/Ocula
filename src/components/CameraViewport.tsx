import {
  Camera,
  Eye,
  EyeOff,
  Loader2,
  Play,
  RefreshCw,
  Square,
  Volume2,
  VolumeX,
  Wand2,
} from 'lucide-react'
import type { ReactNode, RefObject } from 'react'
import type { AppMode, DemoScenario, FatigueSnapshot } from '../types/fatigue'

interface CameraViewportProps {
  videoRef: RefObject<HTMLVideoElement | null>
  canvasRef: RefObject<HTMLCanvasElement | null>
  mode: AppMode
  isLoadingModel: boolean
  cameraError: string | null
  calibrationProgress: number
  calibrationSecondsLeft: number
  showOverlay: boolean
  chimeEnabled: boolean
  demoScenario: DemoScenario
  snapshot: FatigueSnapshot | null
  alertOverlay?: ReactNode
  onStartLive: () => void
  onStartDemo: () => void
  onStop: () => void
  onSkipCalibration: () => void
  onRecalibrate: () => void
  onToggleOverlay: () => void
  onToggleChime: () => void
  onChangeDemoScenario: (scenario: DemoScenario) => void
}

const DEMO_OPTIONS: { id: DemoScenario; label: string }[] = [
  { id: 'cycle', label: 'Auto Cycle' },
  { id: 'alert', label: 'Alert' },
  { id: 'drowsy', label: 'Drowsy' },
  { id: 'fatigued', label: 'Fatigued' },
]

export function CameraViewport({
  videoRef,
  canvasRef,
  mode,
  isLoadingModel,
  cameraError,
  calibrationProgress,
  calibrationSecondsLeft,
  showOverlay,
  chimeEnabled,
  demoScenario,
  snapshot,
  alertOverlay,
  onStartLive,
  onStartDemo,
  onStop,
  onSkipCalibration,
  onRecalibrate,
  onToggleOverlay,
  onToggleChime,
  onChangeDemoScenario,
}: CameraViewportProps) {
  const isLive = mode === 'calibrating' || mode === 'monitoring'
  const isDemo = mode === 'demo'
  const clampedProgress = Math.max(0, Math.min(100, calibrationProgress))

  return (
    <section className="shadow-card flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
      {/* Viewport Area — portrait-friendly on mobile, strict 16:9 on desktop */}
      <div
        className={`relative w-full overflow-hidden bg-slate-900 ${
          isLive
            ? 'aspect-[4/5] max-h-[58svh] sm:aspect-video sm:max-h-none'
            : isDemo
              ? 'min-h-[300px] sm:aspect-video'
              : 'sm:aspect-video'
        }`}
      >
        {/* Live Webcam Video (mirrored) */}
        <video
          ref={videoRef}
          playsInline
          muted
          className={`h-full w-full -scale-x-100 object-cover transition-opacity duration-300 ${
            isLive ? 'opacity-100' : 'pointer-events-none absolute inset-0 opacity-0'
          }`}
        />

        {/* Facial Landmark Overlay Canvas (mirrored to match video) */}
        <canvas
          ref={canvasRef}
          className={`pointer-events-none absolute inset-0 h-full w-full -scale-x-100 transition-opacity duration-200 ${
            isLive && showOverlay ? 'opacity-100' : 'opacity-0'
          }`}
        />

        {/* Idle Welcome State — normal flow on mobile (zero clipping), centered on sm+ */}
        {mode === 'idle' && (
          <div className="bg-viewport-idle-eased relative flex flex-col items-center justify-center px-5 py-8 text-center sm:absolute sm:inset-0 sm:p-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-600/10 text-teal-700 ring-1 ring-teal-600/20 sm:h-14 sm:w-14">
              <Camera className="h-6 w-6 sm:h-7 sm:w-7" />
            </div>
            <h2 className="mt-3.5 text-base font-semibold text-slate-900 sm:text-lg">
              Ready to Monitor Ocular Fatigue
            </h2>
            <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-600 sm:text-sm">
              Ocula analyzes eye openness (EAR), blink duration, PERCLOS, yawns,
              and head posture locally in your browser—no video is ever stored or
              sent to a server.
            </p>

            {cameraError && (
              <div
                role="alert"
                className="mt-3 max-w-md rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-800"
              >
                {cameraError}
              </div>
            )}

            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onStartLive}
                disabled={isLoadingModel}
                className="focus-ring shadow-teal-btn inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-700 disabled:opacity-60"
              >
                {isLoadingModel ? (
                  <>
                    <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                    <span>Loading Vision Model...</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 shrink-0 fill-current" />
                    <span>Start Live Monitor</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={onStartDemo}
                className="focus-ring inline-flex items-center gap-2 whitespace-nowrap rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
              >
                <Wand2 className="h-4 w-4 shrink-0 text-teal-600" />
                <span>Try Demo Mode</span>
              </button>
            </div>
          </div>
        )}

        {/* Demo Simulation Visualizer — Check 3 & 6 & 12: GPU-composited scaleY, eased bg, responsive wrap */}
        {isDemo && (
          <div className="bg-viewport-demo-eased absolute inset-0 flex flex-col items-center justify-between gap-3 p-4 text-white sm:p-6">
            <div className="flex w-full flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-teal-200">
                <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-teal-400" />
                Simulated Telemetry
              </span>
              <div className="flex flex-wrap items-center gap-1 rounded-xl bg-white/10 p-1">
                {DEMO_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeDemoScenario(opt.id)}
                    className={`focus-ring-slate whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                      demoScenario === opt.id
                        ? 'bg-teal-500 text-white'
                        : 'text-slate-200 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Animated Stylized Eye Pair — GPU-composited transform: scaleY() for 60 fps */}
            <div className="flex items-center gap-8 sm:gap-12 isolate">
              {[0, 1].map((eyeIdx) => {
                const ear = snapshot?.avgEar ?? 0.3
                const openScale = Math.max(0.12, Math.min(1, (ear - 0.1) / 0.22))
                const isClosed = snapshot?.eyesClosed ?? false
                return (
                  <div
                    key={eyeIdx}
                    className="flex h-16 w-28 items-center justify-center rounded-full border border-white/15 bg-white/5 sm:h-20 sm:w-32"
                  >
                    <div
                      className={`relative flex h-11 w-20 origin-center items-center justify-center overflow-hidden rounded-full border-2 transition-transform duration-100 will-change-transform sm:w-24 ${
                        isClosed
                          ? 'border-rose-400 bg-rose-500/20'
                          : 'border-teal-400 bg-teal-500/15'
                      }`}
                      style={{ transform: `scaleY(${openScale.toFixed(3)})` }}
                    >
                      <div
                        className={`h-6 w-6 rounded-full ${
                          isClosed ? 'bg-rose-300/70' : 'bg-teal-300'
                        }`}
                      />
                    </div>
                  </div>
                )
              })}
            </div>

            <p className="hidden text-center text-xs text-slate-300 sm:block">
              Previewing live fatigue scoring, EAR timeline dips, and recovery
              alerts. Switch scenarios above or start your webcam anytime.
            </p>
          </div>
        )}

        {/* 5-Second Guided Calibration Overlay — GPU-composited scaleX progress bar */}
        {mode === 'calibrating' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/60 p-4 text-center text-white backdrop-blur-[2px] sm:p-6">
            <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-slate-900/85 px-5 py-5 shadow-xl backdrop-blur-md">
              <p className="font-mono-tabular text-xs font-semibold uppercase tracking-wider text-teal-300">
                Personal Calibration · {calibrationSecondsLeft}s
              </p>
              <h3 className="mt-1 text-base font-semibold">
                Look naturally at the screen
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                Keep your eyes comfortably open and head in your normal posture
                so Ocula learns your personal EAR baseline.
              </p>
              <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full w-full origin-left rounded-full bg-teal-400 transition-transform duration-150 will-change-transform"
                  style={{ transform: `scaleX(${(clampedProgress / 100).toFixed(3)})` }}
                />
              </div>
              <button
                type="button"
                onClick={onSkipCalibration}
                className="focus-ring-slate mt-3 whitespace-nowrap rounded-md px-2 py-1 text-xs font-medium text-slate-200 underline-offset-2 hover:text-white hover:underline"
              >
                Skip &amp; use default thresholds
              </button>
            </div>
          </div>
        )}

        {/* Live HUD Status Pills */}
        {mode === 'monitoring' && (
          <div className="pointer-events-none absolute inset-x-3 top-3 flex flex-wrap items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium backdrop-blur-md ${
                snapshot?.faceDetected
                  ? 'bg-slate-900/70 text-white'
                  : 'bg-amber-600/95 text-white'
              }`}
            >
              <span
                className={`h-2 w-2 shrink-0 rounded-full ${
                  snapshot?.faceDetected
                    ? 'animate-pulse bg-emerald-400'
                    : 'bg-white'
                }`}
              />
              {!snapshot?.faceDetected
                ? 'Center your face in frame'
                : snapshot.expressionPaused
                  ? `${snapshot.expressionLabel ?? 'Expression'} · Paused`
                  : snapshot.eyesResting
                    ? 'Eyes Resting · Alarm Paused'
                    : 'Tracking 478 Landmarks'}
            </span>

            {snapshot?.faceDetected &&
              snapshot.engineUsed === 'cnn-v2' &&
              snapshot.cnnOpenProb !== null && (
                <span
                  className={`font-mono-tabular inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium backdrop-blur-md ${
                    snapshot.eyesClosed
                      ? 'bg-rose-600/90 text-white'
                      : 'bg-teal-700/85 text-white'
                  }`}
                >
                  <span>
                    CNN{' '}
                    {snapshot.eyesClosed
                      ? `${Math.round((1 - snapshot.cnnOpenProb) * 100)}% Closed`
                      : `${Math.round(snapshot.cnnOpenProb * 100)}% Open`}
                  </span>
                  {snapshot.cnnInferenceMs !== null && (
                    <span className="text-white/80">
                      · {snapshot.cnnInferenceMs} ms
                    </span>
                  )}
                </span>
              )}
          </div>
        )}

        {/* Docked Clinical Alert Overlay — zero layout shift, never covers KPIs or timeline */}
        {alertOverlay && (
          <div className="absolute inset-x-3 bottom-3 z-20">{alertOverlay}</div>
        )}
      </div>

      {/* Controls Toolbar — only shown during active live or demo sessions */}
      {(isLive || isDemo) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          {isLive && (
            <>
              <button
                type="button"
                onClick={onToggleOverlay}
                className="focus-ring inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
              >
                {showOverlay ? (
                  <>
                    <Eye className="h-3.5 w-3.5 shrink-0 text-teal-600" />
                    <span>Overlay On</span>
                  </>
                ) : (
                  <>
                    <EyeOff className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span>Overlay Off</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onRecalibrate}
                className="focus-ring inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
              >
                <RefreshCw className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                <span>Recalibrate</span>
              </button>
            </>
          )}

          {(isLive || isDemo) && (
            <button
              type="button"
              onClick={onToggleChime}
              className="focus-ring inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              {chimeEnabled ? (
                <>
                  <Volume2 className="h-3.5 w-3.5 shrink-0 text-teal-600" />
                  <span>Gentle Chime On</span>
                </>
              ) : (
                <>
                  <VolumeX className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <span>Chime Muted</span>
                </>
              )}
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isDemo && (
            <button
              type="button"
              onClick={onStartLive}
              className="focus-ring shadow-teal-btn inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-teal-700"
            >
              <Camera className="h-3.5 w-3.5 shrink-0" />
              <span>Switch to Webcam</span>
            </button>
          )}

          {(isLive || isDemo) && (
            <button
              type="button"
              onClick={onStop}
              className="focus-ring inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100"
            >
              <Square className="h-3 w-3 shrink-0 fill-current" />
              <span>Stop Session</span>
            </button>
          )}
        </div>
      </div>
      )}
    </section>
  )
}
