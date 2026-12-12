---
name: opencv-js-pipeline
description: Build OpenCV.js vision steps correctly.
---

# Build OpenCV.js vision steps correctly

Load cv once and wait for readiness (Promise / onRuntimeInitialized). Read pixels with cv.matFromImageData in a worker. Cap image size before processing. Use RGBA→GRAY conversions explicitly. Every function writes into an output Mat you allocate. Draw intermediate results while developing.
