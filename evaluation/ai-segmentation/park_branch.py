"""Parking as its own small branch on the frozen surface model (Bára 20. 11. 2026: learn parking on the maps of surfaces
where they really tell parking from the rest and cars stand there: Berlin, Vienna, Hamburg; not Prague, whose MTVU has
parking only in the paid zones). The encoder of map5-3 is frozen and shared, so its surfaces and kerbs stay exactly as
they are; a small decoder of its own and one output (parking yes/no per pixel) learn on top of it.
Test: the hand-labelled kerb strips of Brno (never learnt on) and Prague (krajnice.json), the best 2 m band of the
parking probability over ±20 m along the street, as eval_parking.py.
    python evaluation/ai-segmentation/park_branch.py park-b1 [--epochs 20]
"""
import argparse, json, random, sys, time
from pathlib import Path

import numpy as np
import segmentation_models_pytorch as smp
import torch
import torch.nn.functional as F
from PIL import Image

sys.path.insert(0, str(Path(__file__).parent))
from fetch_ortho import CUTS, merc
from train import ENCODERS, HINTS, IGNORE, KINDS5, MEAN, STD, ROOT, augment, build, osm_channels, patch_box, to_tensor

RUNS = ROOT / "runs"
KR = ROOT.parents[1] / "evaluation" / "ortho-osm" / "cars" / "krajnice.json"  # hand-labelled kerb sides (in the main checkout, not in git)


class Branch(torch.nn.Module):
    def __init__(self, base):
        super().__init__()
        meta = json.loads((RUNS / base / "metrics.json").read_text())
        full = build(meta["model"], pretrained=False, channels=3 + len(HINTS), classes=len(KINDS5))
        full.load_state_dict(torch.load(RUNS / base / "model.pt", map_location="cpu"))
        self.encoder = full.encoder
        for p in self.encoder.parameters():
            p.requires_grad = False
        small = smp.Unet(encoder_name=ENCODERS[meta["model"]], encoder_weights=None, in_channels=3 + len(HINTS),
                         decoder_channels=(64, 32, 16, 16, 8), classes=1)
        self.decoder, self.head = small.decoder, small.segmentation_head

    def train(self, mode=True):
        super().train(mode)
        self.encoder.eval()  # frozen, its batch norms too
        return self

    def forward(self, x):
        with torch.no_grad():
            f = self.encoder(x)
        return self.head(self.decoder(f))[:, 0]


def load(city):
    out = []
    for jpg in sorted((ROOT / "patches" / city).glob("*.jpg"), key=lambda p: int(p.stem)):
        png = jpg.with_suffix(".png")
        if not png.exists():
            continue
        img = np.asarray(Image.open(jpg).convert("RGB"), np.float32) / 255
        img = np.concatenate([img, osm_channels(jpg.with_suffix(".json")).astype(np.float32) / 255], axis=2)
        raw = np.asarray(Image.open(png), np.int64)
        lab = np.where(raw == 0, IGNORE, (raw == 4).astype(np.int64))
        out.append((img, lab))
    return out


def strip_scores(model, dev):
    rows = json.loads(KR.read_text())
    out, cache = [], {}
    for r in rows:
        jf = CUTS / r["city"] / f"{r['n']}.json"
        if not jf.exists() or not jf.with_suffix(".jpg").exists():
            continue
        if jf not in cache:
            p = json.loads(jf.read_text())
            img = np.asarray(Image.open(jf.with_suffix(".jpg")).convert("RGB"), np.float32) / 255
            img = np.concatenate([img, osm_channels(jf).astype(np.float32) / 255], axis=2)
            with torch.no_grad():
                cache[jf] = (p, torch.sigmoid(model(to_tensor([img]).to(dev)))[0].cpu().numpy())
        p, prob = cache[jf]
        b, _ = patch_box(p)
        px = p["px"]
        L = [np.array(l) for l in p["lines"]]
        ts = np.array(p["ts"])
        along = (L[2] - L[0]) / 6.0
        kb, sg = r["kb"], (-1 if r["id"].endswith("|A") else 1)
        prof = []
        for t in np.arange(kb - sg * 2.5, kb + sg * 3.5 + sg * 0.01, sg * 0.2):
            i = int(round((t - ts[0]) / (ts[1] - ts[0])))
            vals = []
            if 0 <= i < len(ts):
                for u in np.arange(-20, 20.01, 1.0):
                    mx, my = merc(*(L[1][i] + along[i] * u))
                    c, rr = int((mx - b[0]) / (b[2] - b[0]) * px), int((b[3] - my) / (b[3] - b[1]) * px)
                    if 0 <= rr < px and 0 <= c < px:
                        vals.append(prob[rr, c])
            prof.append(np.mean(vals) if vals else np.nan)
        prof = np.array(prof)
        best = max((np.nanmean(prof[k:k + 10]) for k in range(0, len(prof) - 9) if np.isfinite(prof[k:k + 10]).any()), default=np.nan)
        out.append({**r, "score": float(best)})
    return out


def report(out):
    for city in ("brno", "praha"):
        R = [o for o in out if o["city"] == city and np.isfinite(o["score"])]
        pos = sum(o["label"] for o in R)
        print(f"{city}: {len(R)} stran, auta {pos}")
        for th in (0.2, 0.3, 0.4, 0.5, 0.6, 0.7):
            sel = [o for o in R if o["score"] >= th]
            tp = sum(o["label"] for o in sel)
            print(f"  práh {th}: nalezeno {tp} z {pos}, falešně {len(sel) - tp} z {len(R) - pos}")
        est = [o for o in R if o["parked"]]
        print(f"  dnešní odhad: nalezeno {sum(o['label'] for o in est)} z {pos}, falešně {len(est) - sum(o['label'] for o in est)}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("name")
    ap.add_argument("--base", default="map5-3")
    ap.add_argument("--train", default="wien,berlin,hamburg")
    ap.add_argument("--epochs", type=int, default=20)
    ap.add_argument("--lr", type=float, default=1e-3)
    ap.add_argument("--seed", type=int, default=1)
    a = ap.parse_args()
    random.seed(a.seed); np.random.seed(a.seed); torch.manual_seed(a.seed)
    dev = "mps" if torch.backends.mps.is_available() else "cpu"
    data, val = [], []
    for c in a.train.split(","):
        d = load(c)
        random.Random(c).shuffle(d)
        k = len(d) // 10
        val += d[:k]; data += d[k:]
    print(f"trénink {len(data)} výřezů, validace {len(val)}", flush=True)
    model = Branch(a.base).to(dev)
    params = [p for p in model.parameters() if p.requires_grad]
    print("parametrů větve", sum(p.numel() for p in params))
    opt = torch.optim.AdamW(params, lr=a.lr, weight_decay=0.01)
    pos = np.mean([(l == 1).sum() / max(1, (l != IGNORE).sum()) for _, l in data])
    pw = torch.tensor(min(5.0, (1 - pos) / pos) ** 0.5).to(dev)
    t0 = time.time()
    for ep in range(a.epochs):
        model.train()
        random.shuffle(data)
        for i in range(0, len(data), 8):
            batch = [augment(s[0], s[1], 256) for s in data[i:i + 8]]
            x = to_tensor([b[0] for b in batch]).to(dev)
            y = torch.from_numpy(np.stack([np.ascontiguousarray(b[1]) for b in batch])).to(dev)
            z = model(x)
            m = y != IGNORE
            loss = F.binary_cross_entropy_with_logits(z[m], y[m].float(), pos_weight=pw)
            opt.zero_grad(); loss.backward(); opt.step()
        model.eval()
        inter = union = 0
        with torch.no_grad():
            for img, lab in val:
                p = (model(to_tensor([img]).to(dev))[0] > 0).cpu().numpy()
                m = lab != IGNORE
                inter += (p & (lab == 1) & m).sum(); union += ((p | (lab == 1)) & m).sum()
        print(f"epocha {ep + 1}: IoU stání na validaci {inter / union:.3f} ({time.time() - t0:.0f} s)", flush=True)
    out = RUNS / a.name
    out.mkdir(exist_ok=True)
    torch.save({k: v for k, v in model.state_dict().items() if not k.startswith("encoder.")}, out / "branch.pt")
    res = strip_scores(model, dev)
    (out / "test.json").write_text(json.dumps(res))
    report(res)


if __name__ == "__main__":
    main()
