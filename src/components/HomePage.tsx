import {
  Activity,
  ArrowRight,
  Cpu,
  Eye,
  Layers,
  Play,
  ShieldCheck,
  Sliders,
  Wand2,
} from 'lucide-react'

interface HomePageProps {
  onLaunchLive: () => void
  onLaunchDemo: () => void
  onOpenMonitor: () => void
}

const PIPELINE_STEPS = [
  {
    step: '01',
    title: '5-Second Personal Calibration',
    description:
      'Captures your natural open-eye baseline and head posture—automatically trimming accidental blinks—so thresholds adapt to your eye shape and camera angle.',
    metric: 'Cutoff = 0.74 × Baseline EAR',
    icon: Sliders,
  },
  {
    step: '02',
    title: 'Multi-Signal Ocular Telemetry',
    description:
      'Tracks 478 facial landmarks locally via WebGL to compute Eye Aspect Ratio (EAR), rolling 60-second PERCLOS, blink duration, microsleeps, yawns, and head pitch.',
    metric: '30+ FPS Local Inference',
    icon: Activity,
  },
  {
    step: '03',
    title: 'Calm Fatigue Intervention',
    description:
      'Combines ocular and posture cues into a smooth 0–100 Fatigue Index that surfaces 20-20-20 eye-rest guidance and an optional soft chime before burnout hits.',
    metric: 'Alert · Drowsy · Fatigued',
    icon: ShieldCheck,
  },
] as const

const TRUST_STATS = [
  { value: '478', label: '3D facial landmarks tracked locally' },
  { value: 'Local', label: 'Camera feed stays on your device' },
  { value: '60 s', label: 'Rolling PERCLOS & blink window' },
] as const

export function HomePage({
  onLaunchLive,
  onLaunchDemo,
  onOpenMonitor,
}: HomePageProps) {
  return (
    <div className="w-full">
      {/* Hero Section — Check 15: framed with svh so mobile bars never clip CTAs */}
      <section className="bg-hero-eased border-b border-slate-200/80">
        <div className="mx-auto flex min-h-[calc(100svh-4.5rem)] max-w-7xl flex-col justify-center px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left column — Check 1: strict single vertical alignment rail */}
            <div className="min-w-0 lg:col-span-7">
              <h1 className="text-4xl font-bold tracking-tight text-slate-900 leading-[1.2] sm:text-5xl sm:leading-[1.2]">
                <span className="block">Detect ocular fatigue</span>
                <span className="highlight-mark">before exhaustion sets in.</span>
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600">
                Ocula turns any standard webcam into a real-time ocular wellness
                monitor. By analyzing eyelid geometry, blink rhythm, and posture
                entirely inside your browser, it prompts timely eye rest—without
                a single video frame ever leaving your device.
              </p>

              {/* Check 5 & 16: single-line buttons + hue-tinted shadow on primary teal CTA */}
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onLaunchLive}
                  className="focus-ring shadow-teal-btn inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-teal-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-teal-700"
                >
                  <Play className="h-4 w-4 shrink-0 fill-current" />
                  <span>Launch Live Monitor</span>
                </button>
                <button
                  type="button"
                  onClick={onLaunchDemo}
                  className="focus-ring shadow-card inline-flex items-center gap-2 whitespace-nowrap rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition-colors hover:border-slate-400 hover:bg-slate-50"
                >
                  <Wand2 className="h-4 w-4 shrink-0 text-teal-600" />
                  <span>Preview Demo Mode</span>
                </button>
              </div>

              {/* Trust Strip — aligned to same left rail */}
              <dl className="mt-9 grid grid-cols-3 gap-4 border-t border-slate-200/80 pt-6 sm:max-w-lg sm:gap-6">
                {TRUST_STATS.map((stat) => (
                  <div key={stat.label} className="min-w-0">
                    <dt className="font-mono-tabular text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
                      {stat.value}
                    </dt>
                    <dd className="mt-1 text-xs font-medium leading-snug text-slate-600">
                      {stat.label}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            {/* Right column — Interactive Clinical Preview Card */}
            <div className="min-w-0 lg:col-span-5">
              <div className="shadow-card rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6">
                <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="shadow-teal-icon flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white">
                      <Eye className="h-4.5 w-4.5" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        Live Ocular Snapshot
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        MediaPipe Face Landmarker · WebGL
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-600/20">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    Alert · 14
                  </span>
                </div>

                {/* Stylized Eye-Tracking Frame Preview — Check 8: isolation on overlapping elements */}
                <div className="bg-viewport-demo-eased relative mt-4 overflow-hidden rounded-xl p-5 text-white">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono-tabular text-teal-300">
                      EAR 0.304
                    </span>
                    <span className="font-mono-tabular text-slate-300">
                      PERCLOS 06.2%
                    </span>
                  </div>

                  {/* Overlapping Eye + Landmark Group (isolated so fades stay clean) */}
                  <div className="my-5 flex items-center justify-center gap-6 isolate">
                    {[0, 1].map((idx) => (
                      <div
                        key={idx}
                        className="relative flex h-14 w-24 items-center justify-center rounded-full border border-teal-400/50 bg-teal-500/10"
                      >
                        <div className="h-5 w-5 rounded-full bg-teal-300/90" />
                        {/* 6-point EAR landmark indicators */}
                        <span className="absolute left-1.5 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-teal-200" />
                        <span className="absolute right-1.5 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-teal-200" />
                        <span className="absolute left-1/3 top-1 h-1.5 w-1.5 rounded-full bg-teal-200" />
                        <span className="absolute right-1/3 top-1 h-1.5 w-1.5 rounded-full bg-teal-200" />
                        <span className="absolute bottom-1 left-1/3 h-1.5 w-1.5 rounded-full bg-teal-200" />
                        <span className="absolute bottom-1 right-1/3 h-1.5 w-1.5 rounded-full bg-teal-200" />
                      </div>
                    ))}
                  </div>

                  {/* Smooth multi-stop eased mini EAR waveform */}
                  <svg
                    viewBox="0 0 360 54"
                    className="h-12 w-full"
                    aria-hidden="true"
                  >
                    <defs>
                      <linearGradient id="heroWaveFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#2dd4bf" stopOpacity="0.28" />
                        <stop offset="35%" stopColor="#2dd4bf" stopOpacity="0.14" />
                        <stop offset="70%" stopColor="#2dd4bf" stopOpacity="0.04" />
                        <stop offset="100%" stopColor="#2dd4bf" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    <line
                      x1="0"
                      y1="38"
                      x2="360"
                      y2="38"
                      stroke="#fb7185"
                      strokeWidth="1"
                      strokeDasharray="4 4"
                      strokeOpacity="0.7"
                    />
                    <path
                      d="M0 18 L52 17 L74 19 L86 43 L98 18 L182 17 L212 18 L226 44 L240 18 L314 16 L360 18 L360 54 L0 54 Z"
                      fill="url(#heroWaveFill)"
                    />
                    <path
                      d="M0 18 L52 17 L74 19 L86 43 L98 18 L182 17 L212 18 L226 44 L240 18 L314 16 L360 18"
                      fill="none"
                      stroke="#2dd4bf"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <circle cx="86" cy="43" r="3" fill="#fb7185" />
                    <circle cx="226" cy="44" r="3" fill="#fb7185" />
                  </svg>
                </div>

                {/* Preview Biometric Strip */}
                <div className="mt-4 grid grid-cols-3 gap-2.5">
                  <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-3">
                    <p className="text-xs font-medium text-slate-500">Blink Rate</p>
                    <p className="font-mono-tabular mt-1 text-base font-semibold text-slate-900">
                      16/min
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-3">
                    <p className="text-xs font-medium text-slate-500">Avg Blink</p>
                    <p className="font-mono-tabular mt-1 text-base font-semibold text-slate-900">
                      185 ms
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-3">
                    <p className="text-xs font-medium text-slate-500">Cutoff</p>
                    <p className="font-mono-tabular mt-1 text-base font-semibold text-slate-900">
                      0.210
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onOpenMonitor}
                  className="focus-ring mt-4 inline-flex w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:border-teal-300 hover:bg-teal-50/60 hover:text-teal-800"
                >
                  <span>Open Full Monitoring Dashboard</span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works — 3-Step Clinical Pipeline */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
            How Ocula Works
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            From raw webcam frames to calm, actionable rest prompts.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            Designed around validated ocular fatigue indicators—calibrated to your
            own eyes rather than rigid one-size-fits-all cutoffs.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
          {PIPELINE_STEPS.map((item) => {
            const Icon = item.icon
            return (
              <article
                key={item.step}
                className="shadow-card flex min-w-0 flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 ring-1 ring-teal-600/15">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="font-mono-tabular text-xs font-semibold text-slate-400">
                      STEP {item.step}
                    </span>
                  </div>
                  <h3 className="mt-5 text-base font-semibold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {item.description}
                  </p>
                </div>

                <div className="mt-5 border-t border-slate-100 pt-3.5">
                  <code className="text-xs font-medium text-teal-700">
                    {item.metric}
                  </code>
                </div>
              </article>
            )
          })}
        </div>
      </section>

      {/* Editorial Pull Quote (Check 17: Hang the quote marks) + Engine Architecture */}
      <section className="border-y border-slate-200/80 bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:items-center lg:px-8">
          {/* Hanging Quotation Mark Block */}
          <div className="min-w-0 lg:col-span-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
              Why Ocular Signals Matter
            </p>
            <blockquote className="relative mt-4">
              <p className="hanging-quote relative text-2xl font-semibold leading-snug tracking-tight text-slate-900 sm:text-3xl">
                {/* Optical hanging opening quote matching the closing quote's font, size, and tone */}
                <span
                  aria-hidden="true"
                  className="select-none text-teal-600 sm:absolute sm:-left-[0.46em] sm:top-0"
                >
                  “
                </span>
                Fatigue shows up in your blink duration and eyelid closure minutes
                before you consciously feel exhausted.
                <span aria-hidden="true" className="select-none text-teal-600">
                  ”
                </span>
              </p>
              <footer className="mt-4 text-xs font-medium text-slate-600">
                Built around{' '}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-800">
                  PERCLOS
                </code>{' '}
                (Percentage of Eye Closure) and{' '}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-800">
                  EAR
                </code>{' '}
                (Eye Aspect Ratio) metrics validated in
                blink-velocity research in human factors &amp; clinical vigilance.
              </footer>
            </blockquote>
          </div>

          {/* Pluggable AI Architecture Card */}
          <div className="min-w-0 lg:col-span-6">
            <div className="rounded-2xl border border-slate-200/90 bg-slate-50/80 p-6">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900">
                  Pluggable Detection Architecture
                </h3>
                <code className="rounded-md bg-white px-2 py-0.5 text-xs font-medium text-teal-700 ring-1 ring-slate-200">
                  FatigueEngine
                </code>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                Ocula decouples facial capture from fatigue inference so you can
                benchmark geometric heuristics against a custom-trained deep
                learning model side-by-side.
              </p>

              <div className="mt-4 space-y-3">
                <div className="shadow-card rounded-xl border border-teal-200/80 bg-white p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
                      <Cpu className="h-4 w-4 shrink-0 text-teal-600" />
                      Stage 1 · Landmark Geometry Engine
                    </span>
                    <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-700 ring-1 ring-teal-600/15">
                      Active
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    Google MediaPipe BlazeFace + 478-point Face Mesh CNN (float16)
                    paired with calibrated EAR, 60s PERCLOS, MAR yawns, and head
                    pitch.
                  </p>
                </div>

                <div className="shadow-card rounded-xl border border-teal-200/80 bg-white p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
                      <Layers className="h-4 w-4 shrink-0 text-teal-600" />
                      Stage 2 · Custom MobileNetV2 CNN
                    </span>
                    <span className="font-mono-tabular rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-700 ring-1 ring-teal-600/15">
                      Live · 97.03% Acc
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    Transfer-learned on the MRL Eye Dataset (subject-grouped split,{' '}
                    <code className="text-teal-700">0.9965</code> ROC-AUC) and
                    quantized to <code className="text-teal-700">2.32 MB</code>{' '}
                    INT8 ONNX for local browser inference.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA Band — Check 6 & 16: eased gradient + tinted shadows */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="bg-cta-eased shadow-teal-btn rounded-2xl px-6 py-10 text-white sm:px-10">
          <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <h2 className="text-2xl font-bold tracking-tight">
                Try Ocula live in under 10 seconds.
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-teal-50">
                Use your webcam for real-time 478-point tracking, or launch Demo
                Mode to explore simulated Alert, Drowsy, and Fatigued telemetry
                with zero hardware required.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onLaunchLive}
                className="focus-ring-slate inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-white px-5 py-3 text-sm font-semibold text-teal-800 transition-colors hover:bg-teal-50"
              >
                <Play className="h-4 w-4 shrink-0 fill-current" />
                <span>Start Live Monitor</span>
              </button>
              <button
                type="button"
                onClick={onLaunchDemo}
                className="focus-ring-slate inline-flex items-center gap-2 whitespace-nowrap rounded-xl border border-white/30 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/20"
              >
                <Wand2 className="h-4 w-4 shrink-0" />
                <span>Try Demo Mode</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
