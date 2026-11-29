"""The parking branch learns hatching as a class of its own (Bára 27. 11. 2026: the model took narrow hatching at the
kerb for cars, Ostrava Výškovická; 29. 11.: the zigzag of a bus stop is a class of its own too). The branch of
park_branch.py (park-b1) is tuned further on the hand labels of evaluation/orthophoto/hatch-labels (130 crops of Czech
orthophotos: nothing / parking / hatching / stop) and, so that it does not forget, on the surface maps of Vienna, Berlin
and Hamburg it learnt on (parking yes/no). Its head has four outputs (softmax); for the app the parking logit is
log p(parking) - log p(the rest), so sigmoid() of it is the probability as before (ai-kerbs.js reads it unchanged).
A holdout of the crops (Výškovická always in it) is never learnt on.
    python evaluation/ai-segmentation/hatch_branch.py hatch-1 [--epochs 15]
    python evaluation/ai-segmentation/hatch_branch.py hatch-1 --eval-only      (the holdout, the old and the new branch)
"""
import argparse, json, random, sys, time
from pathlib import Path

import numpy as np
import torch
import torch.nn.functional as F
from PIL import Image

sys.path.insert(0, str(Path(__file__).parent))
from train import IGNORE, ROOT, augment, osm_channels, to_tensor
from park_branch import RUNS, Branch, strip_scores, report

LABELS = Path(__file__).parents[1] / "orthophoto" / "hatch-labels" / "data" / "patches"
NONE, PARK, HATCH, STOP = 0, 1, 2, 3
MASK_TO = np.full(256, IGNORE, np.int64)  # mask.png of make.mjs patches: 0 nothing, 1 parking, 2 hatching, 3 car, 4 stop
MASK_TO[[0, 1, 2, 3, 4]] = [NONE, PARK, HATCH, PARK, STOP]
THRESHOLD = 0.4  # ai-kerbs.js PARK.on


class HatchBranch(Branch):
    """park-b1 with a head of four: nothing, parking, hatching, stop."""

    def __init__(self, base, old):
        super().__init__(base)
        self.load_state_dict(torch.load(RUNS / old / "branch.pt", map_location="cpu"), strict=False)
        conv = self.head[0]
        new = torch.nn.Conv2d(conv.in_channels, 4, conv.kernel_size, padding=conv.padding)
        with torch.no_grad():  # at the start the parking probability is exactly the old branch's
            new.weight.zero_(); new.bias.zero_()
            new.weight[PARK] = conv.weight[0]; new.bias[PARK] = conv.bias[0]
            new.bias[HATCH] = new.bias[STOP] = -12.0
        self.head[0] = new

    def forward(self, x):
        with torch.no_grad():
            f = self.encoder(x)
        return self.head(self.decoder(f))


def park_logit(z):
    """log p(parking) - log p(everything else): the old single output."""
    others = torch.cat([z[:, :PARK], z[:, PARK + 1:]], 1)
    return z[:, PARK] - torch.logsumexp(others, 1)


def load_new():
    out = []
    for jpg in sorted(LABELS.glob("*.jpg")):
        jf = jpg.with_suffix(".json")
        img = np.asarray(Image.open(jpg).convert("RGB"), np.float32) / 255
        img = np.concatenate([img, osm_channels(jf).astype(np.float32) / 255], axis=2)
        lab = MASK_TO[np.asarray(Image.open(jpg.with_name(jpg.stem + ".mask.png")).convert("L"))]
        out.append((jpg.stem, img, lab))
    return out


def old_paths(city):
    """The maps' patches of park_branch.py load(), in its order, only the paths (all of them at once do not fit in 16 GB)."""
    return [j for j in sorted((ROOT / "patches" / city).glob("*.jpg"), key=lambda p: int(p.stem)) if j.with_suffix(".png").exists()]


def load_old_some(paths):
    out = []
    for jpg in paths:
        img = np.asarray(Image.open(jpg).convert("RGB"), np.float32) / 255
        img = np.concatenate([img, osm_channels(jpg.with_suffix(".json")).astype(np.float32) / 255], axis=2)
        raw = np.asarray(Image.open(jpg.with_suffix(".png")), np.int64)
        out.append((img, np.where(raw == 0, IGNORE, (raw == 4).astype(np.int64))))
    return out


def split(data, share=0.22, seed=7):
    """The holdout: about a fifth of each city's set, Výškovická always (the case that started this)."""
    by = {}
    for d in data:
        by.setdefault(d[0].rsplit("-", 1)[0], []).append(d)
    hold, train = [], []
    for k, lst in sorted(by.items()):
        lst = sorted(lst, key=lambda d: d[0])
        random.Random(f"{seed}{k}").shuffle(lst)
        n = max(1, round(len(lst) * share))
        hold += lst[:n]; train += lst[n:]
    for d in list(train):
        if d[0] == "ostrava-43":
            train.remove(d); hold.append(d)
    return train, hold


def probs(model, img, dev, old=False):
    with torch.no_grad():
        z = model(to_tensor([img]).to(dev))
        return torch.sigmoid(z[0] if old else park_logit(z)[0]).cpu().numpy()


def holdout_stats(model, hold, dev, old=False):
    """Per class of the labels: the share of pixels the branch calls parking (≥ 0.4), and per crop whether hatching or a
    stop is taken for parking (more than a fifth of its pixels)."""
    tot = {c: [0, 0] for c in ("none", "park", "hatch", "stop")}
    crops = []
    for name, img, lab in hold:
        p = probs(model, img, dev, old) >= THRESHOLD
        row = {"id": name}
        for c, v in (("none", NONE), ("park", PARK), ("hatch", HATCH), ("stop", STOP)):
            m = lab == v
            tot[c][0] += int((p & m).sum()); tot[c][1] += int(m.sum())
            row[c] = round(float((p & m).sum() / m.sum()), 3) if m.sum() else None
        crops.append(row)
    share = {c: round(a / b, 3) if b else None for c, (a, b) in tot.items()}
    bad = lambda k: sum(1 for r in crops if r[k] is not None and r[k] > 0.2)
    has = lambda k: sum(1 for r in crops if r[k] is not None)
    return {"pixels": share, "hatch_crops_as_parking": [bad("hatch"), has("hatch")], "stop_crops_as_parking": [bad("stop"), has("stop")],
            "park_crops_found": [sum(1 for r in crops if r["park"] is not None and r["park"] >= 0.5), has("park")], "crops": crops}


def old_val_iou(model, val, dev, old=False):
    inter = union = 0
    with torch.no_grad():
        for img, lab in val:
            z = model(to_tensor([img]).to(dev))
            p = ((z[0] if old else park_logit(z)[0]) > 0).cpu().numpy()
            m = lab != IGNORE
            inter += (p & (lab == 1) & m).sum(); union += ((p | (lab == 1)) & m).sum()
    return round(float(inter / union), 3)


class OldAsCallable(torch.nn.Module):
    """The old branch as strip_scores() expects it: one logit per pixel."""

    def __init__(self, m, old):
        super().__init__()
        self.m, self.old = m, old

    def forward(self, x):
        z = self.m(x)
        return z if self.old else park_logit(z)


def train(a, dev, new_train, old_train, old_val):
    model = HatchBranch(a.base, a.old).to(dev)
    params = [p for p in model.parameters() if p.requires_grad]
    opt = torch.optim.AdamW(params, lr=a.lr, weight_decay=0.01)
    counts = np.bincount(np.concatenate([l[l != IGNORE].ravel() for _, _, l in new_train]), minlength=4)
    w = torch.tensor((counts.sum() / np.maximum(counts, 1)) ** 0.5, dtype=torch.float32)
    w = (w / w[NONE]).clamp(max=12).to(dev)
    print("pixely tříd", counts.tolist(), "váhy", [round(x, 2) for x in w.tolist()], flush=True)
    t0 = time.time()
    for ep in range(a.epochs):
        model.train()
        batch_new = [(img, lab) for _, img, lab in new_train] * a.repeat
        batch_old = random.sample(old_train, min(len(old_train), a.old_per_epoch))
        items = [(s, True) for s in batch_new] + [(s, False) for s in batch_old]
        random.shuffle(items)
        for i in range(0, len(items), 8):
            chunk = items[i:i + 8]
            loss = 0
            for is_new in (True, False):
                part = [s for s, n in chunk if n == is_new]
                if not part:
                    continue
                aug = [augment(img, lab, 256 if is_new else 256) for img, lab in part]
                x = to_tensor([b[0] for b in aug]).to(dev)
                y = torch.from_numpy(np.stack([np.ascontiguousarray(b[1]) for b in aug])).to(dev)
                z = model(x)
                if is_new:
                    loss = loss + F.cross_entropy(z, y, weight=w, ignore_index=IGNORE) * len(part) / len(chunk)
                else:  # the maps' labels: parking or not (hatching unknown there)
                    m = y != IGNORE
                    loss = loss + F.binary_cross_entropy_with_logits(park_logit(z)[m], y[m].float()) * len(part) / len(chunk) * a.old_weight
            opt.zero_grad(); loss.backward(); opt.step()
        print(f"epocha {ep + 1}: {time.time() - t0:.0f} s, IoU stání na mapách {old_val_iou(model.eval(), old_val, dev)}", flush=True)
    return model


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("name")
    ap.add_argument("--base", default="map5-3")
    ap.add_argument("--old", default="park-b1")
    ap.add_argument("--epochs", type=int, default=15)
    ap.add_argument("--lr", type=float, default=3e-4)
    ap.add_argument("--repeat", type=int, default=3, help="the labelled crops per epoch, times")
    ap.add_argument("--old-per-epoch", type=int, default=300)
    ap.add_argument("--old-weight", type=float, default=1.0)
    ap.add_argument("--old-keep", type=int, default=250, help="maps' patches kept per city for training")
    ap.add_argument("--seed", type=int, default=1)
    ap.add_argument("--eval-only", action="store_true")
    a = ap.parse_args()
    random.seed(a.seed); np.random.seed(a.seed); torch.manual_seed(a.seed)
    dev = "mps" if torch.backends.mps.is_available() else "cpu"
    new_train, hold = split(load_new())
    print(f"označené výřezy: trénink {len(new_train)}, odložené {len(hold)} ({', '.join(sorted(d[0] for d in hold))})", flush=True)
    old_train, old_val = [], []
    for c in "wien,berlin,hamburg".split(","):
        d = old_paths(c)
        random.Random(c).shuffle(d)  # the same validation as park_branch.py
        k = len(d) // 10
        old_val += load_old_some(d[:k]); old_train += load_old_some(random.Random(a.seed).sample(d[k:], min(len(d) - k, a.old_keep)))
    out = RUNS / a.name
    out.mkdir(exist_ok=True)
    if a.eval_only:
        model = HatchBranch(a.base, a.old).to(dev)
        model.load_state_dict(torch.load(out / "branch.pt", map_location="cpu"), strict=False)
    else:
        model = train(a, dev, new_train, old_train, old_val)
        torch.save({k: v for k, v in model.state_dict().items() if not k.startswith("encoder.")}, out / "branch.pt")
    model.eval()
    oldm = Branch(a.base).to(dev)
    oldm.load_state_dict(torch.load(RUNS / a.old / "branch.pt", map_location="cpu"), strict=False)
    oldm.eval()
    res = {"holdout": [d[0] for d in hold], "before": holdout_stats(oldm, hold, dev, old=True), "after": holdout_stats(model, hold, dev),
           "maps_iou": {"before": old_val_iou(oldm, old_val, dev, old=True), "after": old_val_iou(model, old_val, dev)}}
    for k in ("before", "after"):
        r = res[k]
        print(f"{k}: pixely jako stání {r['pixels']}, šrafy jako stání {r['hatch_crops_as_parking']}, zastávka {r['stop_crops_as_parking']}, stání nalezeno {r['park_crops_found']}")
    print("IoU stání na mapách (Vídeň, Berlín, Hamburk)", res["maps_iou"])
    for k, m in (("before", OldAsCallable(oldm, True)), ("after", OldAsCallable(model, False))):
        print(f"strany obrub Brna a Prahy, {k}:")
        trained = {d[0] for d in new_train}  # the kerb sides of cuts learnt on are left out
        s = [r for r in strip_scores(m, dev) if f"{r['city']}-{r['n']}" not in trained]
        res[f"kerbs_{k}"] = s
        report(s)
    (out / "holdout.json").write_text(json.dumps(res))


if __name__ == "__main__":
    main()
