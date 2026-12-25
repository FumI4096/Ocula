import * as ort from 'onnxruntime-web'
import type {
  CnnModelMetadata,
  CnnPrediction,
  NormalizedLandmark,
} from '../types/fatigue'
import { LEFT_EYE_CONTOUR, RIGHT_EYE_CONTOUR } from './landmarks'

const MODEL_PATH = './models/eye_state_mobilenetv2.onnx'
const METADATA_PATH = './models/eye_state_metadata.json'
const INPUT_SIZE = 64

let sessionPromise: Promise<ort.InferenceSession> | null = null
let metadataPromise: Promise<CnnModelMetadata | null> | null = null
let cropCanvas: HTMLCanvasElement | null = null
let cropCtx: CanvasRenderingContext2D | null = null

function getCropContext(): CanvasRenderingContext2D | null {
  if (!cropCanvas && typeof document !== 'undefined') {
    cropCanvas = document.createElement('canvas')
    cropCanvas.width = INPUT_SIZE
    cropCanvas.height = INPUT_SIZE
    cropCtx = cropCanvas.getContext('2d', { willReadFrequently: true })
  }
  return cropCtx
}

/**
 * Lazily loads the custom INT8 MobileNetV2 ONNX model for 100% on-device
 * browser inference. Uses single-threaded WASM for universal compatibility
 * (including GitHub Pages without COOP/COEP headers).
 */
export function getEyeCnnSession(): Promise<ort.InferenceSession> {
  if (!sessionPromise) {
    // Single-threaded WASM avoids SharedArrayBuffer requirements on static hosts like GitHub Pages
    ort.env.wasm.numThreads = 1
    ort.env.wasm.proxy = false
    ort.env.wasm.wasmPaths =
      'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/'

    sessionPromise = ort.InferenceSession.create(MODEL_PATH, {
      executionProviders: ['wasm'],
      graphOptimizationLevel: 'all',
    }).catch((err) => {
      sessionPromise = null
      throw err
    })
  }
  return sessionPromise
}

export function getEyeCnnMetadata(): Promise<CnnModelMetadata | null> {
  if (!metadataPromise) {
    metadataPromise = fetch(METADATA_PATH)
      .then((res) => (res.ok ? (res.json() as Promise<CnnModelMetadata>) : null))
      .catch(() => null)
  }
  return metadataPromise
}

/**
 * Extracts a padded square eye patch from the live video frame, converts it
 * to luminance grayscale replicated across 3 channels (matching MRL Eye Dataset
 * training distribution), and writes NCHW float32 [0..1] into `dest` at `batchOffset`.
 */
function extractEyeIntoTensor(
  video: HTMLVideoElement,
  landmarks: NormalizedLandmark[],
  indices: readonly number[],
  dest: Float32Array,
  batchOffset: number
): boolean {
  const ctx = getCropContext()
  if (!ctx) return false

  const vw = video.videoWidth
  const vh = video.videoHeight
  if (vw <= 0 || vh <= 0) return false

  let minX = 1
  let maxX = 0
  let minY = 1
  let maxY = 0
  for (const idx of indices) {
    const pt = landmarks[idx]
    if (!pt) continue
    if (pt.x < minX) minX = pt.x
    if (pt.x > maxX) maxX = pt.x
    if (pt.y < minY) minY = pt.y
    if (pt.y > maxY) maxY = pt.y
  }

  const eyeW = (maxX - minX) * vw
  const eyeH = (maxY - minY) * vh
  if (eyeW < 6 || eyeH < 2) return false

  const cx = ((minX + maxX) / 2) * vw
  const cy = ((minY + maxY) / 2) * vh
  // Padded square crop (~1.85x eye width) matches MRL Eye Dataset framing
  const boxSize = Math.max(eyeW * 1.85, eyeH * 2.6, 24)
  const sx = Math.max(0, Math.min(vw - boxSize, cx - boxSize / 2))
  const sy = Math.max(0, Math.min(vh - boxSize, cy - boxSize / 2))
  const sw = Math.min(boxSize, vw - sx)
  const sh = Math.min(boxSize, vh - sy)

  ctx.drawImage(video, sx, sy, sw, sh, 0, 0, INPUT_SIZE, INPUT_SIZE)
  const { data } = ctx.getImageData(0, 0, INPUT_SIZE, INPUT_SIZE)

  const planeSize = INPUT_SIZE * INPUT_SIZE
  const rOffset = batchOffset
  const gOffset = batchOffset + planeSize
  const bOffset = batchOffset + planeSize * 2

  for (let i = 0; i < planeSize; i++) {
    const p = i * 4
    // Convert to luminance grayscale [0..1] to match MRL Eye Dataset domain
    const gray =
      (0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2]) / 255
    dest[rOffset + i] = gray
    dest[gOffset + i] = gray
    dest[bOffset + i] = gray
  }

  return true
}

/**
 * Runs batched ONNX inference on both eyes ([2, 3, 64, 64]) in a single call.
 */
export async function classifyEyesWithCnn(
  session: ort.InferenceSession,
  video: HTMLVideoElement,
  landmarks: NormalizedLandmark[]
): Promise<CnnPrediction | null> {
  const perEyeFloats = 3 * INPUT_SIZE * INPUT_SIZE
  const batchData = new Float32Array(2 * perEyeFloats)

  const leftOk = extractEyeIntoTensor(
    video,
    landmarks,
    LEFT_EYE_CONTOUR,
    batchData,
    0
  )
  const rightOk = extractEyeIntoTensor(
    video,
    landmarks,
    RIGHT_EYE_CONTOUR,
    batchData,
    perEyeFloats
  )

  if (!leftOk || !rightOk) return null

  const t0 = performance.now()
  const tensor = new ort.Tensor('float32', batchData, [2, 3, INPUT_SIZE, INPUT_SIZE])
  const outputs = await session.run({ input: tensor })
  const inferenceMs = Math.round(performance.now() - t0)

  const outputTensor = outputs.open_prob ?? Object.values(outputs)[0]
  if (!outputTensor) return null

  const probs = outputTensor.data as Float32Array
  const leftOpenProb = Math.max(0, Math.min(1, Number(probs[0] ?? 0.5)))
  const rightOpenProb = Math.max(0, Math.min(1, Number(probs[1] ?? 0.5)))

  return {
    leftOpenProb,
    rightOpenProb,
    avgOpenProb: (leftOpenProb + rightOpenProb) / 2,
    inferenceMs,
  }
}
