---
name: mat-memory-hygiene
description: Delete every cv.Mat.
---

# Delete every cv.Mat

Allocate in try, delete in finally. Delete MatVector items you .get(). Reuse Mats across frames where possible. Prove it: run the pipeline 20 times and check the Wasm heap (cv.HEAPU8.length / allocations) does not keep growing.
