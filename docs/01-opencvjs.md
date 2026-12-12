# 1. OpenCV.js for KnotCheck

Sources:
- OpenCV.js tutorials root: https://docs.opencv.org/4.x/d5/d10/tutorial_js_root.html
- Using OpenCV.js: https://docs.opencv.org/4.x/d0/d84/tutorial_js_usage.html
- Image processing (Canny, smoothing, thresholding, morphology): https://docs.opencv.org/4.x/d2/df0/tutorial_js_table_of_contents_imgproc.html
- Contours: https://docs.opencv.org/4.x/d5/daa/tutorial_js_contours_begin.html
- DNN in OpenCV.js (image classification example): https://docs.opencv.org/4.x/d5/d86/tutorial_dnn_javascript.html
- `cv::dnn::readNetFromONNX`: https://docs.opencv.org/4.x/d6/d0f/group__dnn.html

## Loading and knowing when it is ready
- We vendor the official single-file build `vendor/opencv/4.12.0/opencv.js` (WebAssembly embedded as base64). In a worker it is loaded with `importScripts()`.
- Depending on the build, the global `cv` is a ready module, a module that fires `onRuntimeInitialized`, or a **Promise**. Always wait for all three cases before calling any `cv.*` function.

## Functions this app needs
| Step | Function | Why |
|---|---|---|
| read | `cv.matFromImageData(imageData)` | worker has no DOM, so we draw the `ImageBitmap` on an `OffscreenCanvas` and read RGBA pixels |
| size cap | `cv.resize(src, dst, size, 0, 0, cv.INTER_AREA)` | phone photos are 12 MP; capping at 1024 px keeps memory and time small |
| gray / blur | `cv.cvtColor(..., cv.COLOR_RGBA2GRAY)`, `cv.GaussianBlur(..., new cv.Size(5,5), 0)` | remove wood-grain noise before edges |
| edges | `cv.Canny(gray, edges, 40, 120)` | the rope's outline and every crossing produce strong edges |
| join | `cv.dilate(edges, edges, kernel)` | close small gaps so each rope becomes one blob |
| rope outline | `cv.findContours(mask, contours, hierarchy, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE)`, `cv.contourArea` | keep the large contours = the rope |
| knot location | `cv.boxFilter` on the edge map, `cv.minMaxLoc` | a knot is where the rope crosses itself, so edge density peaks there |
| draw | `cv.drawContours`, `cv.rectangle`, `cv.circle`, `cv.putText` | visible result |
| classify | `cv.readNetFromONNX`, `cv.blobFromImage`, `net.setInput`, `net.forward` | run the trained knot classifier |

## cv.dnn with an ONNX model
- The model file must be in Emscripten's in-memory file system first: `cv.FS_createDataFile('/', 'knotnet.onnx', bytes, true, false, false)`, then `cv.readNetFromONNX('knotnet.onnx')`. Load it **once**, keep the `net`.
- `cv.blobFromImage(rgb, 1.0, new cv.Size(144, 96), new cv.Scalar(0,0,0), false, false)` builds the NCHW float tensor. Our model normalizes inside the network, so scale = 1 and mean = 0. We feed **RGB** (not BGR), so `swapRB = false`.
- `net.forward()` returns a 1×10 Mat of logits; we apply softmax in JS.
- Verified in this project: the same input gives identical logits in OpenCV.js 4.12 and in onnxruntime (`tools/verify_onnx.cjs`).

## The one rule
Every `cv.Mat`, `cv.MatVector` and `cv.dnn_Net` lives in WebAssembly memory and must be `.delete()`d. Pattern: create inside `try`, delete in `finally`. Mats returned by `contours.get(i)` must be deleted too.
