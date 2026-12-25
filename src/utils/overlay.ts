import type { FatigueSnapshot, NormalizedLandmark } from '../types/fatigue'
import {
  LEFT_EYE_CONTOUR,
  LEFT_EYE_INDICES,
  MOUTH_INNER_CONTOUR,
  RIGHT_EYE_CONTOUR,
  RIGHT_EYE_INDICES,
} from '../engine/landmarks'

function drawContour(
  ctx: CanvasRenderingContext2D,
  landmarks: NormalizedLandmark[],
  indices: readonly number[],
  width: number,
  height: number,
  strokeStyle: string,
  fillStyle?: string
): void {
  if (indices.length === 0) return
  ctx.beginPath()
  indices.forEach((idx, i) => {
    const pt = landmarks[idx]
    if (!pt) return
    const x = pt.x * width
    const y = pt.y * height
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
  width: number,
  height: number,
  color: string
): void {
  ctx.fillStyle = color
  for (const idx of indices) {
    const pt = landmarks[idx]
    if (!pt) continue
    ctx.beginPath()
    ctx.arc(pt.x * width, pt.y * height, 2.6, 0, Math.PI * 2)
    ctx.fill()
  }
}

export function drawLandmarkOverlay(
  canvas: HTMLCanvasElement,
  landmarks: NormalizedLandmark[] | null,
  snapshot: FatigueSnapshot | null
): void {
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const { width, height } = canvas
  ctx.clearRect(0, 0, width, height)

  if (!landmarks || landmarks.length < 468) return

  const eyesClosed = snapshot?.eyesClosed ?? false
  const yawning = snapshot?.yawning ?? false

  const eyeStroke = eyesClosed ? '#f43f5e' : '#14b8a6'
  const eyeFill = eyesClosed
    ? 'rgba(244, 63, 94, 0.22)'
    : 'rgba(20, 184, 166, 0.14)'
  const dotColor = eyesClosed ? '#fb7185' : '#2dd4bf'

  // Eye contours + 6 EAR measurement points
  drawContour(ctx, landmarks, LEFT_EYE_CONTOUR, width, height, eyeStroke, eyeFill)
  drawContour(ctx, landmarks, RIGHT_EYE_CONTOUR, width, height, eyeStroke, eyeFill)
  drawKeyPoints(ctx, landmarks, LEFT_EYE_INDICES, width, height, dotColor)
  drawKeyPoints(ctx, landmarks, RIGHT_EYE_INDICES, width, height, dotColor)

  // Inner mouth contour for yawn tracking
  const mouthStroke = yawning ? '#f59e0b' : 'rgba(148, 163, 184, 0.6)'
  const mouthFill = yawning ? 'rgba(245, 158, 11, 0.18)' : undefined
  drawContour(
    ctx,
    landmarks,
    MOUTH_INNER_CONTOUR,
    width,
    height,
    mouthStroke,
    mouthFill
  )
}
