---
license: mit
tags:
  - image-classification
  - computer-vision
  - onnx
  - mobilenetv2
  - eye-state
  - fatigue-detection
  - quantized
  - int8
library_name: onnxruntime
pipeline_tag: image-classification
metrics:
  - accuracy
  - precision
  - recall
  - f1
  - roc_auc
---

# Ocula Eye-State MobileNetV2 (INT8 ONNX)

A lightweight **MobileNetV2** convolutional neural network fine-tuned on the **MRL Eye Dataset** to classify cropped eye images as **Closed (`0`)** or **Open (`1`)**. Quantized to **INT8 ONNX (`2.32 MB`)** for fast, 100% client-side inference in browsers (`onnxruntime-web`) and edge devices.

- **Live Web App (Ocula):** https://fumi4096.github.io/Ocula/
- **Source Code & Training Notebook:** https://github.com/FumI4096/Ocula

---

## Model Details

| Property | Value |
| :--- | :--- |
| **Architecture** | MobileNetV2 (ImageNet transfer learning + binary head) |
| **Format** | INT8 Dynamically Quantized ONNX (`opset 14`) |
| **File Size** | `2.32 MB` |
| **Input** | `input`: `float32[batch, 3, 64, 64]` in `[0.0, 1.0]` *(ImageNet normalization is baked into the graph)* |
| **Output** | `open_prob`: `float32[batch, 1]` — probability that the eye is **Open** (`0.0` = Closed, `1.0` = Open) |
| **Training Dataset** | MRL Eye Dataset (24,000 balanced samples, subject-grouped split) |

---

## Evaluation (Unseen-Subject Test Set)

Evaluated on **6,896** eye crops from **subjects never seen during training** (`GroupShuffleSplit` by subject ID):

| Metric | Score |
| :--- | :--- |
| **Accuracy** | **97.03%** |
| **Precision** | **98.77%** |
| **Recall** | **95.39%** |
| **F1 Score** | **97.05%** |
| **ROC-AUC** | **0.9965** |

---

## Usage

### Python (`onnxruntime`)

```python
import numpy as np
import onnxruntime as ort
from PIL import Image

session = ort.InferenceSession("eye_state_mobilenetv2.onnx")

# Load a cropped eye image, convert to grayscale->RGB (matches MRL domain), resize to 64x64
img = Image.open("eye_crop.png").convert("L").convert("RGB").resize((64, 64))
arr = np.asarray(img, dtype=np.float32) / 255.0
tensor = np.transpose(arr, (2, 0, 1))[None, ...]  # [1, 3, 64, 64]

open_prob = float(session.run(None, {"input": tensor})[0][0][0])
state = "Open" if open_prob >= 0.45 else "Closed"
print(f"{state} (open_prob={open_prob:.4f})")
```

### JavaScript / Browser (`onnxruntime-web`)

```ts
import * as ort from 'onnxruntime-web'

const session = await ort.InferenceSession.create('./eye_state_mobilenetv2.onnx', {
  executionProviders: ['wasm'],
})

// `eyeData` is a Float32Array of length 3 * 64 * 64 in NCHW layout, values in [0..1]
const tensor = new ort.Tensor('float32', eyeData, [1, 3, 64, 64])
const outputs = await session.run({ input: tensor })
const openProb = (outputs.open_prob.data as Float32Array)[0]
```

---

## Attribution & Disclaimer
- Trained using the public **MRL Eye Dataset** (Media Research Lab).
- Intended for research, educational, and wellness prototyping—**not** a certified medical diagnostic device.
