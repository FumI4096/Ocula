import type { FaceLandmarker } from '@mediapipe/tasks-vision'
import type * as ort from 'onnxruntime-web'
import { useCallback, useEffect, useRef, useState } from 'react'
import { CameraViewport } from './components/CameraViewport'
import { FatigueGauge } from './components/FatigueGauge'
import { Header, type AppPage } from './components/Header'
import { HomePage } from './components/HomePage'
import { InterventionBanner } from './components/InterventionBanner'
import { MetricsGrid } from './components/MetricsGrid'
import { TelemetryChart } from './components/TelemetryChart'
import { LandmarkFatigueEngine } from './engine/LandmarkFatigueEngine'
import { classifyEyesWithCnn, getEyeCnnSession } from './engine/cnnClassifier'
import { getFaceLandmarker } from './engine/faceLandmarker'
import {
  LEFT_EYE_INDICES,
  RIGHT_EYE_INDICES,
  computeEyeAspectRatio,
  computeHeadPitchRatio,
} from './engine/landmarks'
import { FatigueSimulator } from './engine/simulator'
import {
  DEFAULT_CALIBRATION,
  type AppMode,
  type CalibrationProfile,
  type CnnPrediction,
  type DemoScenario,
  type EngineId,
  type FatigueLevel,
  type FatigueSnapshot,
  type TelemetryPoint,
} from './types/fatigue'
import { playGentleChime } from './utils/audio'
import { drawLandmarkOverlay } from './utils/overlay'

const CALIBRATION_DURATION_MS = 5_000
const MAX_TELEMETRY_POINTS = 110
const CHIME_COOLDOWN_MS = 15_000

export default function App() {
  const [activePage, setActivePage] = useState<AppPage>('home')
  const [activeEngine, setActiveEngine] = useState<EngineId>('landmark-v1')
  const [isLoadingCnn, setIsLoadingCnn] = useState(false)
  const [mode, setMode] = useState<AppMode>('idle')
  const [isLoadingModel, setIsLoadingModel] = useState(false)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [showOverlay, setShowOverlay] = useState(true)
  const [chimeEnabled, setChimeEnabled] = useState(true)
  const [bannerDismissedFor, setBannerDismissedFor] = useState<FatigueLevel | null>(null)

  const [calibration, setCalibration] = useState<CalibrationProfile>(DEFAULT_CALIBRATION)
  const [calibrationProgress, setCalibrationProgress] = useState(0)
  const [calibrationSecondsLeft, setCalibrationSecondsLeft] = useState(5)

  const [demoScenario, setDemoScenario] = useState<DemoScenario>('cycle')
  const [snapshot, setSnapshot] = useState<FatigueSnapshot | null>(null)
  const [telemetry, setTelemetry] = useState<TelemetryPoint[]>([])

  const videoRef = useRef<HTMLVideoElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const landmarkerRef = useRef<FaceLandmarker | null>(null)
  const cnnSessionRef = useRef<ort.InferenceSession | null>(null)
  const cnnBusyRef = useRef(false)
  const lastCnnRunRef = useRef(0)
  const latestCnnPredRef = useRef<CnnPrediction | null>(null)
  const activeEngineRef = useRef<EngineId>(activeEngine)
  const engineRef = useRef<LandmarkFatigueEngine>(new LandmarkFatigueEngine())
  const simulatorRef = useRef<FatigueSimulator>(new FatigueSimulator())
  const rafRef = useRef<number | null>(null)
  const pendingLaunchRef = useRef<'live' | 'demo' | null>(null)

  const modeRef = useRef<AppMode>(mode)
  const showOverlayRef = useRef(showOverlay)
  const chimeEnabledRef = useRef(chimeEnabled)
  const demoScenarioRef = useRef(demoScenario)

  const calibStartRef = useRef<number>(0)
  const calibEarsRef = useRef<number[]>([])
  const calibPitchesRef = useRef<number[]>([])

  const lastChimeAtRef = useRef<number>(0)
  const lastUiPushRef = useRef<number>(0)
  const lastVideoTimeRef = useRef<number>(-1)

  useEffect(() => {
    modeRef.current = mode
  }, [mode])

  useEffect(() => {
    showOverlayRef.current = showOverlay
  }, [showOverlay])

  useEffect(() => {
    chimeEnabledRef.current = chimeEnabled
  }, [chimeEnabled])

  useEffect(() => {
    demoScenarioRef.current = demoScenario
  }, [demoScenario])

  useEffect(() => {
    activeEngineRef.current = activeEngine
    if (activeEngine === 'cnn-v2' && !cnnSessionRef.current) {
      setIsLoadingCnn(true)
      getEyeCnnSession()
        .then((session) => {
          cnnSessionRef.current = session
        })
        .catch(() => {
          setCameraError(
            'Could not load the Stage 2 ONNX CNN model. Falling back to Landmark Engine.'
          )
          setActiveEngine('landmark-v1')
        })
        .finally(() => {
          setIsLoadingCnn(false)
        })
    }
  }, [activeEngine])

  const stopCameraTracks = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d')
      ctx?.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height)
    }
    lastVideoTimeRef.current = -1
  }, [])

  const maybeTriggerChime = useCallback((level: FatigueLevel, now: number) => {
    if (!chimeEnabledRef.current) return
    if (level === 'alert') return
    if (now - lastChimeAtRef.current < CHIME_COOLDOWN_MS) return
    lastChimeAtRef.current = now
    playGentleChime(level)
  }, [])

  const finishCalibration = useCallback((useCollected: boolean) => {
    let nextProfile: CalibrationProfile = { ...DEFAULT_CALIBRATION }

    if (useCollected && calibEarsRef.current.length >= 12) {
      const sortedEars = [...calibEarsRef.current].sort((a, b) => a - b)
      const trimmed = sortedEars.slice(Math.floor(sortedEars.length * 0.25))
      const baselineEar =
        trimmed.reduce((acc, v) => acc + v, 0) / trimmed.length

      const pitches = calibPitchesRef.current
      const baselinePitchRatio =
        pitches.length > 0
          ? pitches.reduce((acc, v) => acc + v, 0) / pitches.length
          : DEFAULT_CALIBRATION.baselinePitchRatio

      nextProfile = {
        baselineEar,
        earClosedThreshold: Math.max(0.14, baselineEar * 0.74),
        baselinePitchRatio,
        isCalibrated: true,
        calibratedAt: Date.now(),
      }
    }

    engineRef.current.setCalibration(nextProfile)
    engineRef.current.reset()
    setCalibration(nextProfile)
    setCalibrationProgress(100)
    setMode('monitoring')
    setTelemetry([])
    setBannerDismissedFor(null)
  }, [])

  const runLiveLoop = useCallback(() => {
    const loop = (now: number) => {
      if (modeRef.current !== 'calibrating' && modeRef.current !== 'monitoring') {
        return
      }

      const video = videoRef.current
      const canvas = canvasRef.current
      const landmarker = landmarkerRef.current

      if (video && landmarker && video.readyState >= 2) {
        if (video.currentTime !== lastVideoTimeRef.current) {
          lastVideoTimeRef.current = video.currentTime
          const videoW = video.videoWidth || 640
          const videoH = video.videoHeight || 480
          const aspectRatio = videoW / videoH

          const result = landmarker.detectForVideo(video, now)
          const landmarks = result.faceLandmarks?.[0] ?? null

          if (modeRef.current === 'calibrating') {
            if (landmarks) {
              const lEar = computeEyeAspectRatio(
                landmarks,
                LEFT_EYE_INDICES,
                aspectRatio
              )
              const rEar = computeEyeAspectRatio(
                landmarks,
                RIGHT_EYE_INDICES,
                aspectRatio
              )
              const avgEar = (lEar + rEar) / 2
              if (avgEar > 0.12 && avgEar < 0.55) {
                calibEarsRef.current.push(avgEar)
              }
              calibPitchesRef.current.push(computeHeadPitchRatio(landmarks))
            }

            if (canvas && showOverlayRef.current) {
              drawLandmarkOverlay(canvas, landmarks, null, videoW, videoH)
            }

            const elapsed = now - calibStartRef.current
            const pct = Math.min(100, (elapsed / CALIBRATION_DURATION_MS) * 100)
            const secsLeft = Math.max(
              1,
              Math.ceil((CALIBRATION_DURATION_MS - elapsed) / 1000)
            )
            if (now - lastUiPushRef.current > 80) {
              lastUiPushRef.current = now
              setCalibrationProgress(pct)
              setCalibrationSecondsLeft(secsLeft)
            }

            if (elapsed >= CALIBRATION_DURATION_MS) {
              finishCalibration(true)
            }
          } else if (modeRef.current === 'monitoring') {
            let blendshapes: Record<string, number> | null = null
            const categories = result.faceBlendshapes?.[0]?.categories
            if (categories && categories.length > 0) {
              blendshapes = {}
              for (const c of categories) {
                blendshapes[c.categoryName] = c.score
              }
            }
            // Run Stage 2 MobileNetV2 ONNX CNN asynchronously (~10 FPS) without blocking video/overlay
            if (
              activeEngineRef.current === 'cnn-v2' &&
              cnnSessionRef.current &&
              landmarks &&
              !cnnBusyRef.current &&
              now - lastCnnRunRef.current >= 95
            ) {
              cnnBusyRef.current = true
              lastCnnRunRef.current = now
              const session = cnnSessionRef.current
              void classifyEyesWithCnn(session, video, landmarks)
                .then((pred) => {
                  latestCnnPredRef.current = pred
                })
                .finally(() => {
                  cnnBusyRef.current = false
                })
            }

            const snap = engineRef.current.processFrame(
              landmarks,
              now,
              blendshapes,
              aspectRatio,
              activeEngineRef.current === 'cnn-v2'
                ? latestCnnPredRef.current
                : null,
              activeEngineRef.current
            )

            if (canvas) {
              if (showOverlayRef.current) {
                drawLandmarkOverlay(canvas, landmarks, snap, videoW, videoH)
              } else {
                const ctx = canvas.getContext('2d')
                ctx?.clearRect(0, 0, canvas.width, canvas.height)
              }
            }

            maybeTriggerChime(snap.level, now)

            if (now - lastUiPushRef.current >= 75) {
              lastUiPushRef.current = now
              setSnapshot(snap)
              if (snap.faceDetected) {
                setTelemetry((prev) => {
                  const next: TelemetryPoint = {
                    timestamp: now,
                    ear: snap.avgEar,
                    perclos: snap.perclos,
                    score: snap.fatigueScore,
                    eyesClosed: snap.eyesClosed,
                  }
                  const updated = [...prev, next]
                  return updated.length > MAX_TELEMETRY_POINTS
                    ? updated.slice(updated.length - MAX_TELEMETRY_POINTS)
                    : updated
                })
              }
            }
          }
        }
      }

      rafRef.current = requestAnimationFrame(loop)
    }

    rafRef.current = requestAnimationFrame(loop)
  }, [finishCalibration, maybeTriggerChime])

  const startLive = useCallback(async () => {
    stopCameraTracks()
    setCameraError(null)
    setIsLoadingModel(true)

    try {
      const [landmarker, stream] = await Promise.all([
        getFaceLandmarker(),
        navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 960 },
            height: { ideal: 540 },
            facingMode: 'user',
          },
          audio: false,
        }),
      ])

      landmarkerRef.current = landmarker
      streamRef.current = stream

      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
      }

      calibStartRef.current = performance.now()
      calibEarsRef.current = []
      calibPitchesRef.current = []
      setCalibrationProgress(0)
      setCalibrationSecondsLeft(5)
      setBannerDismissedFor(null)
      setMode('calibrating')
      modeRef.current = 'calibrating'
      runLiveLoop()
    } catch (err) {
      stopCameraTracks()
      const msg =
        err instanceof DOMException && err.name === 'NotAllowedError'
          ? 'Camera access is blocked. Allow webcam permission in your browser address bar, or select Try Demo Mode.'
          : 'Webcam or vision model could not start. Check that your camera is free, or select Try Demo Mode.'
      setCameraError(msg)
      setMode('idle')
    } finally {
      setIsLoadingModel(false)
    }
  }, [runLiveLoop, stopCameraTracks])

  const startDemo = useCallback(() => {
    stopCameraTracks()
    setCameraError(null)
    simulatorRef.current.reset()
    setCalibration({
      baselineEar: 0.305,
      earClosedThreshold: 0.21,
      baselinePitchRatio: 0.56,
      isCalibrated: true,
      calibratedAt: Date.now(),
    })
    setTelemetry([])
    setBannerDismissedFor(null)
    setMode('demo')
    modeRef.current = 'demo'

    const loop = (now: number) => {
      if (modeRef.current !== 'demo') return
      if (now - lastUiPushRef.current >= 90) {
        lastUiPushRef.current = now
        const snap = simulatorRef.current.sample(demoScenarioRef.current, now)
        setSnapshot(snap)
        maybeTriggerChime(snap.level, now)
        setTelemetry((prev) => {
          const next: TelemetryPoint = {
            timestamp: now,
            ear: snap.avgEar,
            perclos: snap.perclos,
            score: snap.fatigueScore,
            eyesClosed: snap.eyesClosed,
          }
          const updated = [...prev, next]
          return updated.length > MAX_TELEMETRY_POINTS
            ? updated.slice(updated.length - MAX_TELEMETRY_POINTS)
            : updated
        })
      }
      rafRef.current = requestAnimationFrame(loop)
    }

    rafRef.current = requestAnimationFrame(loop)
  }, [maybeTriggerChime, stopCameraTracks])

  const handleStop = useCallback(() => {
    stopCameraTracks()
    engineRef.current.reset()
    setMode('idle')
    setSnapshot(null)
    setTelemetry([])
    setBannerDismissedFor(null)
  }, [stopCameraTracks])

  const handleRecalibrate = useCallback(() => {
    if (modeRef.current !== 'monitoring') return
    calibStartRef.current = performance.now()
    calibEarsRef.current = []
    calibPitchesRef.current = []
    setCalibrationProgress(0)
    setCalibrationSecondsLeft(5)
    setMode('calibrating')
    modeRef.current = 'calibrating'
  }, [])

  const handleNavigate = useCallback(
    (page: AppPage) => {
      if (page === 'home' && modeRef.current !== 'idle') {
        handleStop()
      }
      setActivePage(page)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    },
    [handleStop]
  )

  const handleLaunchFromHome = useCallback((target: 'live' | 'demo') => {
    pendingLaunchRef.current = target
    setActivePage('monitor')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  // Trigger deferred live/demo launch once Monitor view & <video> element mount
  useEffect(() => {
    if (activePage !== 'monitor') return
    const pending = pendingLaunchRef.current
    if (!pending) return
    pendingLaunchRef.current = null
    if (pending === 'live') {
      void startLive()
    } else {
      startDemo()
    }
  }, [activePage, startDemo, startLive])

  useEffect(() => {
    if (snapshot && snapshot.level !== bannerDismissedFor) {
      if (snapshot.level === 'alert') {
        setBannerDismissedFor(null)
      }
    }
  }, [snapshot, bannerDismissedFor])

  useEffect(() => {
    return () => {
      stopCameraTracks()
    }
  }, [stopCameraTracks])

  const isSessionActive = mode === 'monitoring' || mode === 'demo'
  const showBanner =
    activePage === 'monitor' &&
    isSessionActive &&
    snapshot !== null &&
    !snapshot.eyesResting &&
    snapshot.level !== 'alert' &&
    bannerDismissedFor !== snapshot.level

  return (
    <div className="flex min-h-svh flex-col bg-slate-50 text-slate-900">
      <Header
        activePage={activePage}
        activeEngine={activeEngine}
        isLoadingCnn={isLoadingCnn}
        isSessionActive={isSessionActive}
        onNavigate={handleNavigate}
        onSelectEngine={(id) => setActiveEngine(id)}
      />

      {activePage === 'home' ? (
        <main className="flex-1">
          <HomePage
            onLaunchLive={() => handleLaunchFromHome('live')}
            onLaunchDemo={() => handleLaunchFromHome('demo')}
            onOpenMonitor={() => handleNavigate('monitor')}
          />
        </main>
      ) : (
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-4 sm:px-6 lg:px-8">
          {/* Single-Viewport Cockpit: Camera + Timeline (left 7/12) | Fatigue Gauge + 2x3 KPIs (right 5/12) */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start">
            <div className="min-w-0 space-y-4 lg:col-span-7">
              <CameraViewport
                videoRef={videoRef}
                canvasRef={canvasRef}
                mode={mode}
                isLoadingModel={isLoadingModel}
                cameraError={cameraError}
                calibrationProgress={calibrationProgress}
                calibrationSecondsLeft={calibrationSecondsLeft}
                showOverlay={showOverlay}
                chimeEnabled={chimeEnabled}
                demoScenario={demoScenario}
                snapshot={snapshot}
                alertOverlay={
                  showBanner && snapshot ? (
                    <InterventionBanner
                      level={snapshot.level}
                      activeSignals={snapshot.activeSignals}
                      chimeEnabled={chimeEnabled}
                      onToggleChime={() => setChimeEnabled((prev) => !prev)}
                      onDismiss={() => setBannerDismissedFor(snapshot.level)}
                    />
                  ) : undefined
                }
                onStartLive={startLive}
                onStartDemo={startDemo}
                onStop={handleStop}
                onSkipCalibration={() => finishCalibration(false)}
                onRecalibrate={handleRecalibrate}
                onToggleOverlay={() => setShowOverlay((prev) => !prev)}
                onToggleChime={() => setChimeEnabled((prev) => !prev)}
                onChangeDemoScenario={(s) => setDemoScenario(s)}
              />

              <TelemetryChart
                points={telemetry}
                earThreshold={calibration.earClosedThreshold}
                baselineEar={calibration.baselineEar}
              />
            </div>

            <div className="min-w-0 space-y-4 lg:col-span-5">
              <FatigueGauge
                snapshot={snapshot}
                calibration={calibration}
                isActive={isSessionActive}
              />

              <MetricsGrid
                snapshot={snapshot}
                earThreshold={calibration.earClosedThreshold}
                isActive={isSessionActive}
              />
            </div>
          </div>
        </main>
      )}

      {/* Shared Clinical Wellness Footer */}
      <footer className="border-t border-slate-200/80 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-center text-xs text-slate-600 sm:flex-row sm:px-6 sm:text-left lg:px-8">
          <p>
            <strong className="font-semibold text-slate-800">Ocula</strong> ·
            Wellness &amp; fatigue awareness prototype. Not a certified medical
            diagnostic device.
          </p>
          <p className="text-xs text-slate-500">
            Powered by MediaPipe Face Landmarker &amp; Custom MobileNetV2 ONNX CNN
          </p>
        </div>
      </footer>
    </div>
  )
}
