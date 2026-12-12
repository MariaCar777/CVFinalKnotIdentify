# 6. The 10Knots dataset and the knot classifier

Sources:
- 10Knots dataset (Joseph Cameron, CC BY-SA 4.0): https://www.kaggle.com/josephcameron/10knots
- The dataset author's project (images mirrored in `Datasets/dataResized`): https://github.com/JoeCameron1/IndividualProject
- Knots-10 benchmark paper (2026), which uses the same photos: https://arxiv.org/abs/2603.23286
- PyTorch ONNX export: https://pytorch.org/docs/stable/onnx.html · ONNX operators: https://onnx.ai/onnx/operators/

## Dataset
- 10 knots tied in climbing rope: Alpine Butterfly, Bowline, Clove Hitch, Figure-8 Knot, Figure-8 Loop, Fisherman's Knot, Flemish Bend, Overhand Knot, Reef Knot, Slip Knot.
- 1,444 photos (300×200): **1,170 training** (117 per knot, in three lighting setups × three tightness levels) and **274 validation** (27–31 per knot).
- All photos: one knot on a wooden table, two rope colors. That's both its strength (clean) and its limit (see below).
- Get it: `bash tools/get_dataset.sh` (sparse checkout of the images only, ~13 MB).

## Model (KnotNet v1)
- Small CNN trained **from scratch** (pretrained weights could not be downloaded in the build environment): 5 blocks of [Conv 3×3 → BatchNorm → ReLU] ×2 + MaxPool (32→64→96→128→192 channels), global average pool, dropout 0.4, linear layer to 10 classes. **1.02 M parameters, 4.1 MB** as ONNX.
- Input **1×3×96×144, RGB 0..255**; normalization `(x − 127.5) / 127.5` is inside the model, so the browser passes raw pixels.
- Training: 55 epochs, AdamW + one-cycle learning rate, label smoothing 0.1, batch 32. Augmentation: random crop, horizontal/vertical flips, ±25° rotation, ±15% scale, brightness/contrast/per-channel color gain, occasional grayscale and blur. About 30 s per epoch on 2 CPU cores.
- Inference: the photo and its mirror image are both classified and the probabilities averaged (test-time augmentation).
- Script: `tools/train_knotnet.py`; packaging: `tools/package_model.py`.

## Results (validation photos the model never trained on)

**Accuracy: 98.2% (269 / 274).**

| Knot | Accuracy |
|---|---|
| Alpine Butterfly Knot | 87.1% (27/31) |
| Bowline Knot | 100% |
| Clove Hitch | 100% |
| Figure-8 Knot | 100% |
| Figure-8 Loop | 100% |
| Fisherman's Knot | 100% |
| Flemish Bend | 100% |
| Overhand Knot | 100% |
| Reef Knot | 100% |
| Slip Knot | 96.3% (26/27) |

Full confusion matrix: `models/metrics.json`. The 5 mistakes: 4 Alpine Butterflies (called Bowline, Clove Hitch, Flemish Bend or Slip Knot) and 1 Slip Knot (called Bowline).

**Browser parity:** on a real validation photo, OpenCV.js 4.12 (`cv.dnn`) and onnxruntime give the same logits (max difference 9.5 × 10⁻⁷): `node knowledge/ml-model-engineer/examples/02-verify-parity.cjs`.

## Honest limits
- The checkpoint with the best validation accuracy was kept, so 98.2% is slightly optimistic; there is no separate test set.
- Every photo is the same table, light setups and two ropes. Photos of knots on a harness, at a crag, with other rope colors or busy backgrounds are **out of distribution**, so expect lower accuracy there. The app shows a low-confidence warning below 50% and a "no rope found" warning when OpenCV finds almost no rope.
- The model names a knot; it cannot tell whether the knot is tied, dressed or backed up correctly. Hence the learning-aid notice on every result.
