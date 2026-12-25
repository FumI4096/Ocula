import type { FatigueSnapshot, NormalizedLandmark } from '../types/fatigue'
import {
  LEFT_EYE_CONTOUR,
  LEFT_EYE_INDICES,
  MOUTH_INNER_CONTOUR,
  RIGHT_EYE_CONTOUR,
  RIGHT_EYE_INDICES,
} from '../engine/landmarks'

interface CoverTransform {
  offsetX: number
  offsetY: number
  drawW: number
  drawH: number
}

/**
 * Computes the exact CSS `object-cover` mapping from normalized video landmarks
 * [0..1] onto the visible canvas box, keeping overlays pixel-aligned across
 * landscape desktop webcams and portrait mobile cameras.
 */
function computeCoverTransform(
  canvasW: number,
  canvasH: number,
  videoW: number,
  videoH: number
): CoverTransform {
  if (videoW <= 0 || videoH <= 0 || canvasW <= 0 || canvasH <= 0) {
    return { offsetX: 0, offsetY: 0, drawW: canvasW, drawH: canvasH }
  }

  const videoAspect = videoW / videoH
  const canvasAspect = canvasW / canvasH

  if (videoAspect > canvasAspect) {
    // Video is wider than container: height matches, left/right cropped
    const drawH = canvasH
    const drawW = canvasH * videoAspect
    return { offsetX: (canvasW - drawW) / 2, offsetY: 0, drawW, drawH }
  }

  // Video is taller than container (e.g., portrait phone camera): width matches, top/bottom cropped
  const drawW = canvasW
  const drawH = canvasW / videoAspect
  return { offsetX: 0, offsetY: (canvasH - drawH) / 2, drawW, drawH }
}

function drawContour(
  ctx: CanvasRenderingContext2D,
  landmarks: NormalizedLandmark[],
  indices: readonly number[],
  t: CoverTransform,
  strokeStyle: string,
  fillStyle?: string
): void {
  if (indices.length === 0) return
  ctx.beginPath()
  indices.forEach((idx, i) => {
    const pt = landmarks[idx]
    if (!pt) return
    const x = t.offsetX + pt.x * t.drawW
    const y = t.offsetY + pt.y * t.drawH
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  })
  ctx.closePath()
  if (fillStyle) {
    ctx.fillStyle = fillStyle
    ctx.fill()
  }
  ctx.strokeStyle = strokeStyle
  ctx.lineWidth = 1.75
  ctx.stroke()
}

function drawKeyPoints(
  ctx: CanvasRenderingContext2D,
  landmarks: NormalizedLandmark[],
  indices: readonly number[],
  t: CoverTransform,
  color: string
): void {
  ctx.fillStyle = color
  for (const idx of indices) {
    const pt = landmarks[idx]
    if (!pt) continue
    ctx.beginPath()
    ctx.arc(
      t.offsetX + pt.x * t.drawW,
      t.offsetY + pt.y * t.drawH,
      2.6,
      0,
      Math.PI * 2
    )
    ctx.fill()
  }
}

export function drawLandmarkOverlay(
  canvas: HTMLCanvasElement,
  landmarks: NormalizedLandmark[] | null,
  snapshot: FatigueSnapshot | null,
  videoWidth: number,
  videoHeight: number
): void {
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const displayW = canvas.clientWidth || canvas.width
  const displayH = canvas.clientHeight || canvas.height
  const targetW = Math.max(1, Math.round(displayW * dpr))
  const targetH = Math.max(1, Math.round(displayH * dpr))

  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW
    canvas.height = targetH
  }

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, displayW, displayH)

  if (!landmarks || landmarks.length < 468) return

  const t = computeCoverTransform(displayW, displayH, videoWidth, videoHeight)

  const eyesClosed = snapshot?.eyesClosed ?? false
  const yawning = snapshot?.yawning ?? false

  const eyeStroke = eyesClosed ? '#f43f5e' : '#14b8a6'
  const eyeFill = eyesClosed
    ? 'rgba(244, 63, 94, 0.22)'
    : 'rgba(20, 184, 166, 0.14)'
  const dotColor = eyesClosed ? '#fb7185' : '#2dd4bf'

  drawContour(ctx, landmarks, LEFT_EYE_CONTOUR, t, eyeStroke, eyeFill)
  drawContour(ctx, landmarks, RIGHT_EYE_CONTOUR, t, eyeStroke, eyeFill)
  drawKeyPoints(ctx, landmarks, LEFT_EYE_INDICES, t, dotColor)
  drawKeyPoints(ctx, landmarks, RIGHT_EYE_INDICES, t, dotColor)

  const mouthStroke = yawning ? '#f59e0b' : 'rgba(148, 163, 184, 0.6)'
  const mouthFill = yawning ? 'rgba(245, 158, 11, 0.18)' : undefined
  drawContour(ctx, landmarks, MOUTH_INNER_CONTOUR, t, mouthStroke, mouthFill)
}
