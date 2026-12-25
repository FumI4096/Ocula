import type { EngineMetadata } from '../types/fatigue'

/**
 * Stage 2 Custom MobileNetV2 CNN (INT8 ONNX) trained on the MRL Eye Dataset.
 * Runs 100% locally in the browser via ONNX Runtime Web.
 */
export const CNN_ENGINE_METADATA: EngineMetadata = {
  id: 'cnn-v2',
  name: 'Custom MobileNetV2 CNN',
  stageLabel: 'Stage 2 · Active',
  description:
    'Transfer-learned MobileNetV2 CNN (INT8 ONNX, 2.32 MB) trained on the MRL Eye Dataset (97.03% unseen-subject accuracy, 0.9965 ROC-AUC).',
  available: true,
}
