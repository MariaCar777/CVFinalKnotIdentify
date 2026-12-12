# Training a small CNN and exporting it for OpenCV.js
Sources: https://pytorch.org/docs/stable/onnx.html · https://onnx.ai/onnx/operators/ · https://docs.opencv.org/4.x/d6/d0f/group__dnn.html · https://onnxruntime.ai/docs/get-started/with-python.html · 10Knots: https://www.kaggle.com/josephcameron/10knots

- Keep the network to ops OpenCV dnn supports well: Conv, BatchNormalization, Relu, MaxPool, GlobalAveragePool/ReduceMean, Flatten, Gemm, Sub/Div by constants. Export with a fixed input shape and `opset_version=11`.
- Put normalization inside the model (`(x - 127.5) / 127.5`) so the browser passes raw 0..255 pixels; this removes the most common pre-processing mismatch.
- With ~1,200 images and no pretrained weights available, use strong augmentation (crops, flips, rotations, brightness/contrast/color, occasional grayscale and blur) and label smoothing; report validation accuracy **per class**.
- Verify the export: same input → same logits in onnxruntime and OpenCV.js (max abs diff < 1e-3).
- Honest limits: the dataset is one wooden table and two rope colors; real-world photos (harness, crag, different ropes) are out of distribution.
