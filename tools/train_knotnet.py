"""(owner: Kestrel, ml-model-engineer)  Run: bash tools/get_dataset.sh && EPOCHS=55 python3 tools/train_knotnet.py
Train a compact knot classifier on 10Knots (from scratch) and export it to ONNX for OpenCV.js.

Input to the exported model: float32 RGB in 0..255, shape (1, 3, 96, 144)  [H=96, W=144]
(normalization happens inside the model, so the browser only needs cv.blobFromImage(rgb, 1, size)).
Output: logits (1, 10). Classes are in classes.json (alphabetical folder order).
"""
import glob, json, os, random, time
import numpy as np, cv2, torch, torch.nn as nn, torch.nn.functional as F

torch.set_num_threads(2)
random.seed(0); np.random.seed(0); torch.manual_seed(0)
ROOT = os.environ.get('KNOTS', '/tmp/knotsrepo') + '/Datasets/dataResized'
OUT = os.environ.get('OUT', 'out')
os.makedirs(OUT, exist_ok=True)
H, W = 96, 144
CLASSES = sorted(os.listdir(f'{ROOT}/train'))

def load(split):
    X, y = [], []
    for ci, c in enumerate(CLASSES):
        for f in sorted(glob.glob(f'{ROOT}/{split}/{c}/**/*.jpg', recursive=True)):
            im = cv2.imread(f)[:, :, ::-1]                 # BGR -> RGB
            X.append(cv2.resize(im, (W + 18, H + 12), interpolation=cv2.INTER_AREA)); y.append(ci)
    return np.stack(X), np.array(y)

Xtr, ytr = load('train'); Xva, yva = load('validation')
print('train', Xtr.shape, 'val', Xva.shape, flush=True)

def augment(im):
    # random crop from the slightly larger image
    oy, ox = np.random.randint(0, 13), np.random.randint(0, 19)
    im = im[oy:oy + H, ox:ox + W].astype(np.float32)
    if random.random() < 0.5: im = im[:, ::-1]
    if random.random() < 0.3: im = im[::-1, :]
    # small rotation + scale
    if random.random() < 0.7:
        M = cv2.getRotationMatrix2D((W / 2, H / 2), random.uniform(-25, 25), random.uniform(0.85, 1.15))
        im = cv2.warpAffine(np.ascontiguousarray(im), M, (W, H), borderMode=cv2.BORDER_REFLECT)
    # color: brightness / contrast / per-channel gain (different rope colors, lights)
    im = im * random.uniform(0.7, 1.3) + random.uniform(-25, 25)
    im = im * np.random.uniform(0.85, 1.15, size=3)
    if random.random() < 0.2:                       # occasional grayscale
        g = im.mean(axis=2, keepdims=True); im = np.repeat(g, 3, axis=2)
    if random.random() < 0.3:
        im = cv2.GaussianBlur(im, (3, 3), 0)
    return np.clip(im, 0, 255)

def center(im):
    return im[6:6 + H, 9:9 + W].astype(np.float32)

class KnotNet(nn.Module):
    def __init__(self, n=10):
        super().__init__()
        self.register_buffer('mean', torch.tensor([127.5, 127.5, 127.5]).view(1, 3, 1, 1))
        def block(i, o):
            return nn.Sequential(nn.Conv2d(i, o, 3, padding=1, bias=False), nn.BatchNorm2d(o), nn.ReLU(inplace=True),
                                 nn.Conv2d(o, o, 3, padding=1, bias=False), nn.BatchNorm2d(o), nn.ReLU(inplace=True),
                                 nn.MaxPool2d(2))
        self.features = nn.Sequential(block(3, 32), block(32, 64), block(64, 96), block(96, 128), block(128, 192))
        self.drop = nn.Dropout(0.4)
        self.fc = nn.Linear(192, n)
    def forward(self, x):                     # x: RGB 0..255
        x = (x - self.mean) / 127.5
        x = self.features(x)
        x = F.adaptive_avg_pool2d(x, 1).flatten(1)
        return self.fc(self.drop(x))

model = KnotNet(len(CLASSES))
print('params', sum(p.numel() for p in model.parameters()), flush=True)
EPOCHS, BS = int(os.environ.get('EPOCHS', 70)), 32
opt = torch.optim.AdamW(model.parameters(), lr=2e-3, weight_decay=5e-4)
sched = torch.optim.lr_scheduler.OneCycleLR(opt, max_lr=3e-3, total_steps=EPOCHS * int(np.ceil(len(Xtr) / BS)))
to_t = lambda a: torch.from_numpy(np.ascontiguousarray(np.stack(a)).transpose(0, 3, 1, 2)).float()
Xva_t = to_t([center(i) for i in Xva]); yva_t = torch.from_numpy(yva)

def evaluate(tta=True):
    model.eval()
    with torch.no_grad():
        logits = model(Xva_t)
        if tta: logits = logits.softmax(1) + model(torch.flip(Xva_t, dims=[3])).softmax(1)
    return (logits.argmax(1) == yva_t).float().mean().item(), logits

best = 0
for ep in range(EPOCHS):
    model.train(); t0 = time.time(); idx = np.random.permutation(len(Xtr)); tot = 0
    for b in range(0, len(idx), BS):
        bi = idx[b:b + BS]
        xb = to_t([augment(Xtr[i]) for i in bi]); yb = torch.from_numpy(ytr[bi])
        loss = F.cross_entropy(model(xb), yb, label_smoothing=0.1)
        opt.zero_grad(); loss.backward(); opt.step(); sched.step(); tot += loss.item() * len(bi)
    acc, _ = evaluate()
    if acc >= best:
        best = acc; torch.save(model.state_dict(), f'{OUT}/best.pt')
    print(f'epoch {ep+1:3d}  loss {tot/len(idx):.3f}  val_acc {acc:.3f}  best {best:.3f}  {time.time()-t0:.0f}s', flush=True)

model.load_state_dict(torch.load(f'{OUT}/best.pt'))
acc, logits = evaluate()
pred = logits.argmax(1).numpy()
cm = np.zeros((len(CLASSES), len(CLASSES)), int)
for t, p in zip(yva, pred): cm[t, p] += 1
per_class = {c: round(cm[i, i] / cm[i].sum(), 3) for i, c in enumerate(CLASSES)}
json.dump({'val_accuracy_tta': round(acc, 4), 'per_class': per_class, 'confusion': cm.tolist(), 'classes': CLASSES,
           'epochs': EPOCHS, 'train_images': len(Xtr), 'val_images': len(Xva)}, open(f'{OUT}/metrics.json', 'w'), indent=1)
json.dump(CLASSES, open(f'{OUT}/classes.json', 'w'))
model.eval()
torch.onnx.export(model, torch.zeros(1, 3, H, W), f'{OUT}/knotnet.onnx', input_names=['input'], output_names=['logits'],
                  opset_version=11, dynamo=False)
print('FINAL val acc (TTA)', acc, per_class, flush=True)
