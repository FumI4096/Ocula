import { Cpu, Eye, Layers } from 'lucide-react'
import { useState } from 'react'
import { CNN_ENGINE_METADATA } from '../engine/CnnPlaceholderEngine'
import type { EngineId } from '../types/fatigue'

export type AppPage = 'home' | 'monitor'

interface HeaderProps {
  activePage: AppPage
  activeEngine: EngineId
  isSessionActive: boolean
  onNavigate: (page: AppPage) => void
  onSelectEngine: (id: EngineId) => void
}

export function Header({
  activePage,
  activeEngine,
  isSessionActive,
  onNavigate,
  onSelectEngine,
}: HeaderProps) {
  const [showStage2Info, setShowStage2Info] = useState(false)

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
                  Stage 1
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

        {/* Right Controls: Engine Switcher (on Monitor) + Privacy Badge */}
        <div className="flex flex-wrap items-center gap-2.5">
          {activePage === 'monitor' && (
            <div className="relative">
              <div
                className="flex items-center rounded-xl bg-slate-100 p-1 text-xs font-medium"
                role="group"
                aria-label="Detection Engine"
              >
                <button
                  type="button"
                  onClick={() => {
                    onSelectEngine('landmark-v1')
                    setShowStage2Info(false)
                  }}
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
                  onClick={() => setShowStage2Info((prev) => !prev)}
                  aria-expanded={showStage2Info}
                  className="focus-ring inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-slate-600 transition-colors hover:text-slate-900"
                  title="Stage 2 CNN Roadmap"
                >
                  <Layers className="h-3.5 w-3.5 shrink-0 text-teal-600" />
                  <span>Custom CNN</span>
                  <span className="rounded bg-slate-200/90 px-1.5 py-0.5 text-[11px] font-semibold text-slate-700">
                    Stage 2
                  </span>
                </button>
              </div>

              {showStage2Info && (
                <div className="shadow-card absolute right-0 mt-2 w-[min(20rem,calc(100vw-2rem))] rounded-2xl border border-slate-200 bg-white p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
                        {CNN_ENGINE_METADATA.stageLabel}
                      </p>
                      <h3 className="mt-0.5 text-sm font-semibold text-slate-900">
                        {CNN_ENGINE_METADATA.name}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowStage2Info(false)}
                      className="focus-ring whitespace-nowrap rounded-md px-1.5 py-0.5 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                    >
                      Close
                    </button>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">
                    {CNN_ENGINE_METADATA.description}
                  </p>
                  <div className="mt-3 rounded-lg bg-slate-50 p-2.5 text-xs text-slate-600">
                    Built on a pluggable{' '}
                    <code className="text-teal-700">FatigueEngine</code>{' '}
                    interface so the trained ONNX CNN drops right into this
                    toggle.
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
