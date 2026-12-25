import type { TelemetryPoint } from '../types/fatigue'

interface TelemetryChartProps {
  points: TelemetryPoint[]
  earThreshold: number
  baselineEar: number
}

const MIN_EAR = 0.05

export function TelemetryChart({
  points,
  earThreshold,
  baselineEar,
}: TelemetryChartProps) {
  // Dynamically scale Y-axis ceiling so wide/expressive open-eye EARs (e.g. 0.48-0.55) never clip
  const peakPointEar = points.reduce((max, pt) => Math.max(max, pt.ear), 0)
  const maxEar = Math.max(0.42, baselineEar * 1.25, peakPointEar * 1.12)

  const width = 640
  const height = 128
  const padX = 8
  const padY = 10
  const plotW = width - padX * 2
  const plotH = height - padY * 2

  const mapY = (ear: number) => {
    const clamped = Math.max(MIN_EAR, Math.min(maxEar, ear))
    const ratio = (clamped - MIN_EAR) / (maxEar - MIN_EAR)
    return padY + plotH * (1 - ratio)
  }

  const thresholdY = mapY(earThreshold)
  const baselineY = mapY(baselineEar)

  const gridValues = [0.25, 0.5, 0.75].map(
    (frac) => MIN_EAR + frac * (maxEar - MIN_EAR)
  )

  const coords = points.map((pt, i) => {
    const x =
      points.length <= 1
        ? padX
        : padX + (i / (points.length - 1)) * plotW
    const y = mapY(pt.ear)
    return { x, y, eyesClosed: pt.eyesClosed }
  })

  const linePath =
    coords.length > 1
      ? coords
          .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
          .join(' ')
      : ''

  const areaPath =
    coords.length > 1
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padY + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padY + plotH).toFixed(1)} Z`
      : ''

  return (
    <section className="shadow-card rounded-2xl border border-slate-200/80 bg-white p-4">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-slate-900">
            Live Eye Openness Timeline (EAR)
          </h2>
          <p className="text-xs text-slate-500">
            Dips below the dashed cutoff register as blinks or closures
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3.5 text-xs font-medium text-slate-600">
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span className="h-2 w-2 rounded-full bg-teal-600" />
            Live EAR
          </span>
          <span className="font-mono-tabular inline-flex items-center gap-1.5 whitespace-nowrap">
            <span className="h-0.5 w-3.5 border-t border-dashed border-rose-500" />
            Cutoff ({earThreshold.toFixed(2)})
          </span>
        </div>
      </div>

      <div className="relative overflow-hidden rounded-xl border border-slate-200/70 bg-slate-50/70">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-28 w-full sm:h-32"
          preserveAspectRatio="none"
          aria-label="Live Eye Aspect Ratio telemetry chart"
        >
          <defs>
            <linearGradient id="earGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0d9488" stopOpacity="0.24" />
              <stop offset="28%" stopColor="#0d9488" stopOpacity="0.14" />
              <stop offset="58%" stopColor="#0d9488" stopOpacity="0.06" />
              <stop offset="82%" stopColor="#0d9488" stopOpacity="0.018" />
              <stop offset="100%" stopColor="#0d9488" stopOpacity="0" />
            </linearGradient>
          </defs>

          {gridValues.map((val, idx) => {
            const y = mapY(val)
            return (
              <line
                key={idx}
                x1={padX}
                x2={width - padX}
                y1={y}
                y2={y}
                stroke="#e2e8f0"
                strokeWidth="1"
              />
            )
          })}

          <rect
            x={padX}
            y={thresholdY}
            width={plotW}
            height={Math.max(0, padY + plotH - thresholdY)}
            fill="rgba(244, 63, 94, 0.06)"
          />

          <line
            x1={padX}
            x2={width - padX}
            y1={baselineY}
            y2={baselineY}
            stroke="#94a3b8"
            strokeWidth="1"
            strokeDasharray="3 4"
          />

          <line
            x1={padX}
            x2={width - padX}
            y1={thresholdY}
            y2={thresholdY}
            stroke="#f43f5e"
            strokeWidth="1.5"
            strokeDasharray="5 4"
          />

          {areaPath && <path d={areaPath} fill="url(#earGradient)" />}
          {linePath && (
            <path
              d={linePath}
              fill="none"
              stroke="#0d9488"
              strokeWidth="2.2"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          )}

          {coords.map(
            (c, i) =>
              c.eyesClosed && (
                <circle key={i} cx={c.x} cy={c.y} r="2.6" fill="#e11d48" />
              )
          )}
        </svg>

        {points.length < 2 && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs font-medium text-slate-500">
            Waiting for live ocular stream...
          </div>
        )}
      </div>
    </section>
  )
}
