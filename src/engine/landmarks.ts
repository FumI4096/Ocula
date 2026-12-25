import type { NormalizedLandmark } from '../types/fatigue'

/**
 * MediaPipe Face Landmarker (478-point mesh) indices for eye & mouth geometry.
 */
export const LEFT_EYE_INDICES = [33, 160, 158, 133, 153, 144] as const
export const RIGHT_EYE_INDICES = [362, 385, 387, 263, 373, 380] as const

export const LEFT_EYE_CONTOUR = [
  33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246,
] as const

export const RIGHT_EYE_CONTOUR = [
  362, 382, 381, 380, 374, 373, 390, 249, 263, 466, 388, 387, 386, 385, 384, 398,
] as const

export const MOUTH_INNER_CONTOUR = [
  78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308, 324, 318, 402, 317, 14, 87, 178, 88, 95,
] as const

const FOREHEAD_INDEX = 10
const NOSE_TIP_INDEX = 1
const CHIN_INDEX = 152

function dist2D(
  a: NormalizedLandmark,
  b: NormalizedLandmark,
  aspectRatio = 1
): number {
  const dx = (a.x - b.x) * aspectRatio
  const dy = a.y - b.y
  return Math.hypot(dx, dy)
}

/**
 * Computes the Eye Aspect Ratio (EAR) from 6 ordered eye landmarks:
 * [outerCorner, upper1, upper2, innerCorner, lower2, lower1]
 * Scales X by video aspectRatio (videoWidth / videoHeight) so EAR is
 * geometrically identical on both landscape desktop and portrait mobile cameras.
 */
export function computeEyeAspectRatio(
  landmarks: NormalizedLandmark[],
  indices: readonly [number, number, number, number, number, number],
  aspectRatio = 1
): number {
  const [p1, p2, p3, p4, p5, p6] = indices.map((i) => landmarks[i])
  if (!p1 || !p2 || !p3 || !p4 || !p5 || !p6) return 0

  const vertical1 = dist2D(p2, p6, aspectRatio)
  const vertical2 = dist2D(p3, p5, aspectRatio)
  const horizontal = dist2D(p1, p4, aspectRatio)

  if (horizontal < 1e-6) return 0
  return (vertical1 + vertical2) / (2 * horizontal)
}

/**
 * Computes the Mouth Aspect Ratio (MAR) for yawn detection.
 */
export function computeMouthAspectRatio(
  landmarks: NormalizedLandmark[],
  aspectRatio = 1
): number {
  const leftCorner = landmarks[61]
  const rightCorner = landmarks[291]
  const upperMid = landmarks[13]
  const lowerMid = landmarks[14]
  const upperLeft = landmarks[81]
  const lowerLeft = landmarks[178]
  const upperRight = landmarks[311]
  const lowerRight = landmarks[402]

  if (
    !leftCorner ||
    !rightCorner ||
    !upperMid ||
    !lowerMid ||
    !upperLeft ||
    !lowerLeft ||
    !upperRight ||
    !lowerRight
  ) {
    return 0
  }

  const width = dist2D(leftCorner, rightCorner, aspectRatio)
  if (width < 1e-6) return 0

  const v1 = dist2D(upperMid, lowerMid, aspectRatio)
  const v2 = dist2D(upperLeft, lowerLeft, aspectRatio)
  const v3 = dist2D(upperRight, lowerRight, aspectRatio)

  return (v1 + v2 + v3) / (3 * width)
}

/**
 * Computes a scale-invariant vertical pitch ratio using forehead, nose tip, and chin.
 * Higher values indicate the head is tilting downward.
 */
export function computeHeadPitchRatio(landmarks: NormalizedLandmark[]): number {
  const forehead = landmarks[FOREHEAD_INDEX]
  const nose = landmarks[NOSE_TIP_INDEX]
  const chin = landmarks[CHIN_INDEX]

  if (!forehead || !nose || !chin) return 0.56

  const faceHeight = chin.y - forehead.y
  if (Math.abs(faceHeight) < 1e-6) return 0.56

  return (nose.y - forehead.y) / faceHeight
}

/**
 * Converts deviation from calibrated pitch ratio into approximate degrees.
 * Positive degrees = tilting downward (nodding).
 */
export function pitchRatioToDegrees(currentRatio: number, baselineRatio: number): number {
  return (currentRatio - baselineRatio) * 165
}
