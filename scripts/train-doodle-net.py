"""Trains the raccoon lock's doodle net and writes lib/sim/net-weights.json plus test samples.

  uv run --with torch --with numpy scripts/train-doodle-net.py <cache dir>

Data: Quick, Draw! by Google, CC BY 4.0. Only the first rows of each class are fetched.
"""
import base64, json, pathlib, sys, urllib.parse, urllib.request
import numpy as np, torch, torch.nn as nn, torch.nn.functional as F

CLASSES = ["raccoon", "cat", "bear", "key", "coffee cup", "book", "fish", "moon", "bicycle", "computer"]
TRAIN, TEST = 30000, 2000
cache, root = pathlib.Path(sys.argv[1]), pathlib.Path(__file__).parent.parent
torch.manual_seed(7); np.random.seed(7)

def load(name):
    f = cache / f"{name}.bin"
    if not f.exists():
        url = "https://storage.googleapis.com/quickdraw_dataset/full/numpy_bitmap/" + urllib.parse.quote(name) + ".npy"
        req = urllib.request.Request(url, headers={"Range": f"bytes=0-{200 + 784 * (TRAIN + TEST)}"})
        f.write_bytes(urllib.request.urlopen(req).read())
    raw = f.read_bytes()
    start = 10 + int.from_bytes(raw[8:10], "little")  # npy v1 header
    return np.frombuffer(raw, np.uint8, 784 * (TRAIN + TEST), start).reshape(-1, 1, 28, 28)

data = [load(c) for c in CLASSES]
xtr = torch.tensor(np.concatenate([d[:TRAIN] for d in data])).float() / 255
xte = torch.tensor(np.concatenate([d[TRAIN:] for d in data])).float() / 255
ytr = torch.arange(len(CLASSES)).repeat_interleave(TRAIN); yte = torch.arange(len(CLASSES)).repeat_interleave(TEST)

class Net(nn.Module):
    def __init__(s):
        super().__init__()
        s.a, s.b, s.c = nn.Conv2d(1, 16, 5, 2, 2), nn.Conv2d(16, 32, 3, 2, 1), nn.Conv2d(32, 64, 3, 2, 1)
        s.d = nn.Linear(64 * 16, len(CLASSES))
    def forward(s, x, drop=0.0):
        x = F.relu(s.c(F.relu(s.b(F.relu(s.a(x))))))
        return s.d(F.dropout(x.flatten(1), drop, s.training))

def augment(x):
    n = len(x); r = (torch.rand(n) - .5) * .5; k = 1 + (torch.rand(n) - .5) * .35
    t = torch.zeros(n, 2, 3)
    t[:, 0, 0] = k * r.cos(); t[:, 0, 1] = -r.sin(); t[:, 1, 0] = r.sin(); t[:, 1, 1] = k * r.cos()
    t[:, :, 2] = (torch.rand(n, 2) - .5) * .2
    return F.grid_sample(x, F.affine_grid(t, x.shape, align_corners=False), align_corners=False)

net, epochs, batch = Net(), 16, 256
opt = torch.optim.AdamW(net.parameters(), 3e-3, weight_decay=1e-3)
sched = torch.optim.lr_scheduler.OneCycleLR(opt, 8e-3, total_steps=epochs * (len(xtr) // batch + 1))
def score(m):
    m.eval()
    with torch.no_grad(): p = torch.cat([m(b) for b in xte.split(2000)])
    return p
for e in range(epochs):
    net.train()
    for i in torch.randperm(len(xtr)).split(batch):
        loss = F.cross_entropy(net(augment(xtr[i]), .2), ytr[i], label_smoothing=.05)
        opt.zero_grad(); loss.backward(); opt.step(); sched.step()
    print(e, round((score(net).argmax(1) == yte).float().mean().item(), 4), flush=True)

layers = {}
with torch.no_grad():  # symmetric int8 per layer; the test set is scored on the rounded weights
    for n, p in net.named_parameters():
        scale = p.abs().max().item() / 127
        q = (p / scale).round().clamp(-127, 127)
        p.copy_(q * scale)
        layers[n] = {"scale": scale, "data": base64.b64encode(q.to(torch.int8).numpy().tobytes()).decode()}
p = score(net); hit = p.argmax(1) == yte
report = {"accuracy": round(hit.float().mean().item(), 3), "raccoonRecall": round(hit[:TEST].float().mean().item(), 3),
          "falseRaccoon": round((p[TEST:].argmax(1) == 0).float().mean().item(), 4), "tested": len(yte),
          "params": sum(q.numel() for q in net.parameters())}
print(report); print("per class", {c: round(hit[i * TEST:(i + 1) * TEST].float().mean().item(), 3) for i, c in enumerate(CLASSES)})
(root / "lib/sim").mkdir(exist_ok=True)
(root / "lib/sim/net-weights.json").write_text(json.dumps({"classes": CLASSES, **report, "layers": layers}))
pick = [0, 1, TEST + 3, 3 * TEST + 5, 8 * TEST + 2]
(root / "lib/sim/net-samples.json").write_text(json.dumps([{"pixels": base64.b64encode((xte[i] * 255).round().to(torch.uint8).numpy().tobytes()).decode(),
    "logits": [round(v, 4) for v in p[i].tolist()]} for i in pick]))
