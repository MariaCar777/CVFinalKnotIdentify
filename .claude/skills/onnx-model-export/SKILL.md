---
name: onnx-model-export
description: Export and load an ONNX classifier.
---

# Export and load an ONNX classifier

Export with fixed input shape and opset ≤ 13 for OpenCV 4.x dnn. Put normalization inside the model. Verify: same input → same logits in onnxruntime and OpenCV.js (max abs diff < 1e-3). In the browser: fetch bytes, cv.FS_createDataFile, cv.readNetFromONNX once, blobFromImage with the exact training size and channel order.
