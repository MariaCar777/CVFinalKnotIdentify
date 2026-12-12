TO: Iris (opencv-expert)
TASK: js/pipeline.js — find rope (Canny+contours) and knot (edge density peak), classify with cv.dnn.
INPUTS: docs/01-opencvjs.md, models/knotnet-v1.onnx (from Kestrel), model input 144x96 RGB 0..255.
DONE WHEN: works in Node on 10 validation photos, every Mat deleted, hand-off report returned.
REVIEWER: Forge (memory) + Kestrel (pre-processing parity).
