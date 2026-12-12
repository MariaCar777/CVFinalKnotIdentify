# OpenCV.js core notes
Sources: https://docs.opencv.org/4.x/d0/d84/tutorial_js_usage.html · https://docs.opencv.org/4.x/de/d06/tutorial_js_basic_ops.html · https://docs.opencv.org/4.x/d5/daa/tutorial_js_contours_begin.html · https://docs.opencv.org/4.x/d7/de1/tutorial_js_canny.html

- `cv.imread(canvasOrImg)` and `cv.matFromImageData(imageData)` return **RGBA** `CV_8UC4` Mats. Convert explicitly: `cv.COLOR_RGBA2GRAY`, `cv.COLOR_RGBA2RGB`.
- Functions write into an output Mat you allocate: `cv.Canny(src, dst, t1, t2)`.
- `cv.Canny`: hysteresis thresholds; a 1:2 to 1:3 ratio is recommended. Blur first (GaussianBlur 5×5) to suppress texture.
- `cv.findContours(binary, contours (MatVector), hierarchy (Mat), mode, method)`; `RETR_EXTERNAL` keeps outer outlines only. `contours.get(i)` returns a Mat you must delete.
- `cv.boxFilter(src, dst, -1, ksize)` is a normalized box blur: on a 0/1 edge map it gives *edge density* per window.
- `cv.minMaxLoc(mat)` returns `{minVal, maxVal, minLoc, maxLoc}` (single-channel only).
- `cv.pointPolygonTest(contour, pt, false)` is ≥ 0 when the point is inside or on the contour.
- Colors in `cv.Scalar` follow the Mat's channel order (RGBA for images from the browser).
