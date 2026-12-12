# Minimal export pattern (the full script is tools/train_knotnet.py).
import torch, torch.nn as nn
class Net(nn.Module):
    def __init__(self):
        super().__init__(); self.c = nn.Conv2d(3, 8, 3, padding=1); self.fc = nn.Linear(8, 10)
    def forward(self, x):
        x = (x - 127.5) / 127.5                      # normalization inside the model
        return self.fc(torch.relu(self.c(x)).mean((2, 3)))
m = Net().eval()
torch.onnx.export(m, torch.zeros(1, 3, 96, 144), 'tiny.onnx', input_names=['input'], output_names=['logits'], opset_version=11, dynamo=False)
print('exported tiny.onnx')
