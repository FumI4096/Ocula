import { Cpu, Eye, Layers, Loader2 } from 'lucide-react'
import type { EngineId } from '../types/fatigue'

export type AppPage = 'home' | 'monitor'

interface HeaderProps {
  activePage: AppPage
  activeEngine: EngineId
  isLoadingCnn: boolean
  isSessionActive: boolean
  onNavigate: (page: AppPage) => void
  onSelectEngine: (id: EngineId) => void
}

export function Header({
  activePage,
  activeEngine,
  isLoadingCnn,
  isSessionActive,
  onNavigate,
  onSelectEngine,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        {/* Brand + Primary Nav */}
        <div className="flex min-w-0 items-center gap-4 sm:gap-6">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="focus-ring group flex shrink-0 items-center gap-2.5 rounded-xl text-left"
          >
            <span className="shadow-teal-icon flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white transition-transform duration-150 group-hover:scale-[1.03]">
              <Eye className="h-5 w-5" />
            </span>
            <span>
              <span className="flex items-center gap-2">
                <span className="text-base font-bold tracking-tight text-slate-900">
                  Ocula
                </span>
                <span className="rounded-full bg-teal-50 px-2 py-0.5 text-xs font-medium text-teal-700 ring-1 ring-teal-600/15">
                  {activeEngine === 'cnn-v2' ? 'Stage 2 · CNN' : 'Stage 1'}
                </span>
              </span>
              <span className="hidden text-xs font-medium text-slate-500 sm:block">
                Ocular Fatigue Intervention
              </span>
            </span>
          </button>

          {/* Primary Page Navigation */}
          <nav
            aria-label="Primary navigation"
            className="flex items-center rounded-xl bg-slate-100 p-1 text-xs font-semibold"
          >
            <button
              type="button"
              onClick={() => onNavigate('home')}
              aria-current={activePage === 'home' ? 'page' : undefined}
              className={`focus-ring whitespace-nowrap rounded-lg px-3 py-1.5 transition-colors ${
                activePage === 'home'
                  ? 'shadow-card bg-white text-slate-900'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => onNavigate('monitor')}
              aria-current={activePage === 'monitor' ? 'page' : undefined}
              className={`focus-ring inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 transition-colors ${
                activePage === 'monitor'
                  ? 'shadow-card bg-white text-slate-900'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {isSessionActive && (
                <span
                  className="h-2 w-2 rounded-full bg-emerald-500"
                  aria-hidden="true"
                />
              )}
              <span>Monitor</span>
            </button>
          </nav>
        </div>

        {/* Right Controls: Live Engine Switcher (Stage 1 Landmark vs Stage 2 Custom CNN) */}
        <div className="flex flex-wrap items-center gap-2.5">
          {activePage === 'monitor' && (
            <div
              className="flex items-center rounded-xl bg-slate-100 p-1 text-xs font-medium"
              role="group"
              aria-label="Detection Engine"
            >
              <button
                type="button"
                onClick={() => onSelectEngine('landmark-v1')}
                className={`focus-ring inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 transition-colors ${
                  activeEngine === 'landmark-v1'
                    ? 'shadow-card bg-white text-slate-900'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Cpu className="h-3.5 w-3.5 shrink-0 text-teal-600" />
                <span>Landmark Engine</span>
              </button>
              <button
                type="button"
                onClick={() => onSelectEngine('cnn-v2')}
                className={`focus-ring inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 transition-colors ${
                  activeEngine === 'cnn-v2'
                    ? 'shadow-card bg-white text-slate-900'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title="Custom MobileNetV2 ONNX CNN (97.03% unseen-subject accuracy)"
              >
                {isLoadingCnn ? (
                  <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-teal-600" />
                ) : (
                  <Layers className="h-3.5 w-3.5 shrink-0 text-teal-600" />
                )}
                <span>Custom CNN</span>
                <span className="rounded bg-teal-50 px-1.5 py-0.5 text-[11px] font-semibold text-teal-700 ring-1 ring-teal-600/15">
                  97% Acc
                </span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
