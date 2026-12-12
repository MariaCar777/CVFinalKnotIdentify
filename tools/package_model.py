"""Package the trained model for the app (owner: Kestrel, ml-model-engineer).
- copies out/knotnet.onnx -> models/knotnet-v1.onnx, classes.json, metrics.json
- writes models/parity.json (one real validation photo + onnxruntime logits) for the OpenCV.js parity check
- picks sample photos the app ships with (validation photos, never used in training)
Run from the repo root: OUT=out KNOTS=/tmp/knotsrepo python3 tools/package_model.py
"""
import glob, json, os, shutil
import cv2, numpy as np, onnxruntime as ort

OUT = os.environ.get('OUT', 'out')
VAL = os.environ.get('KNOTS', '/tmp/knotsrepo') + '/Datasets/dataResized/validation'
H, W = 96, 144
shutil.copy(f'{OUT}/knotnet.onnx', 'models/knotnet-v1.onnx')
shutil.copy(f'{OUT}/classes.json', 'models/classes.json')
shutil.copy(f'{OUT}/metrics.json', 'models/metrics.json')
classes = json.load(open('models/classes.json'))
sess = ort.InferenceSession('models/knotnet-v1.onnx')

def probs(rgb):
    x = cv2.resize(rgb, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32).transpose(2, 0, 1)[None]
    l1 = sess.run(None, {'input': x})[0][0]; l2 = sess.run(None, {'input': x[..., ::-1].copy()})[0][0]
    sm = lambda l: np.exp(l - l.max()) / np.exp(l - l.max()).sum()
    return (sm(l1) + sm(l2)) / 2, l1, x

# Parity data: one real photo, exactly as the browser will feed it.
first = sorted(glob.glob(f'{VAL}/Bowline Knot/*.jpg'))[0]
rgb = cv2.imread(first)[:, :, ::-1]
small = cv2.resize(rgb, (W, H), interpolation=cv2.INTER_AREA)
_, logits, _ = probs(rgb)
json.dump({'w': W, 'h': H, 'rgb': small.reshape(-1).tolist(), 'logits': [float(v) for v in logits], 'source': os.path.basename(first)},
          open('models/parity.json', 'w'))

# Samples: for each chosen class, the validation photo with the median confidence among correct predictions
# (typical, not cherry-picked as the easiest).
CHOICES = {'Figure-8 Loop': 'figure-8-loop', 'Bowline Knot': 'bowline', 'Clove Hitch': 'clove-hitch',
           'Alpine Butterfly Knot': 'alpine-butterfly', 'Flemish Bend': 'flemish-bend', 'Reef Knot': 'reef-knot'}
os.makedirs('samples', exist_ok=True)
credits = []
for cls, slug in CHOICES.items():
    ci = classes.index(cls); scored = []
    for f in sorted(glob.glob(f'{VAL}/{cls}/*.jpg')):
        p, _, _ = probs(cv2.imread(f)[:, :, ::-1])
        if int(p.argmax()) == ci: scored.append((float(p[ci]), f))
    scored.sort(); conf, f = scored[len(scored) // 2]
    shutil.copy(f, f'samples/{slug}.jpg'); credits.append(f'- `samples/{slug}.jpg`: {cls}, 10Knots validation/{cls}/{os.path.basename(f)}')
    print(f'{slug}: {os.path.basename(f)} conf {conf:.2f} ({len(scored)} correct)')
open('samples/CREDITS.md', 'w').write('# Sample photos\n\nFrom the **10Knots** dataset by Joseph Cameron, licensed CC BY-SA 4.0 '
    '(https://www.kaggle.com/josephcameron/10knots). Validation split: the model never saw these during training.\n\n' + '\n'.join(credits) + '\n')
print('packaged', os.path.getsize('models/knotnet-v1.onnx'), 'bytes')
