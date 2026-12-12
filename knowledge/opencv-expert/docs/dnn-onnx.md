# cv.dnn with ONNX in OpenCV.js
Sources: https://docs.opencv.org/4.x/d5/d86/tutorial_dnn_javascript.html · https://docs.opencv.org/4.x/d6/d0f/group__dnn.html

- Put the model bytes in the Emscripten FS: `cv.FS_createDataFile('/', 'model.onnx', bytes, true, false, false)`, then `net = cv.readNetFromONNX('model.onnx')`.
- `cv.blobFromImage(img, scalefactor, size, mean, swapRB, crop)` → NCHW float blob. It resizes to `size` (width, height). Mean is subtracted *before* scaling.
- `net.setInput(blob); const out = net.forward();` → logits Mat; read `out.data32F`.
- Preprocessing must match training **exactly**: size, channel order (RGB vs BGR), normalization.
- Delete `blob`, `out`, and finally `net` when done.
