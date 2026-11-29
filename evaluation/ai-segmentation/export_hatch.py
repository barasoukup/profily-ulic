"""The surface model with the hatching branch (hatch_branch.py) as one ONNX model for the browser (Bára 29. 11. 2026):
input "image" as export_park.py, outputs "logits" (the five kinds, unchanged), "parking" (log p(parking) - log p(rest),
so ai-kerbs.js's sigmoid gives the probability as with the old branch) and "hatch" (the same for hatching or a stop's
zigzag, where nobody parks; the app does not read it yet).
    python evaluation/ai-segmentation/export_hatch.py map5-3 hatch-1 <out.onnx>
then quantize.py as for street.onnx.
"""
import sys
from pathlib import Path
import json
import torch
sys.path.insert(0, str(Path(__file__).parent))
from train import build, HINTS, KINDS5
from park_branch import RUNS
from hatch_branch import HatchBranch, park_logit, HATCH, STOP

base, branch, dst = sys.argv[1:4]
meta = json.loads((RUNS / base / "metrics.json").read_text())
full = build(meta["model"], pretrained=False, channels=3 + len(HINTS), classes=len(KINDS5))
full.load_state_dict(torch.load(RUNS / base / "model.pt", map_location="cpu"))
br = HatchBranch(base, "park-b1")
br.load_state_dict(torch.load(RUNS / branch / "branch.pt", map_location="cpu"), strict=False)


class Both(torch.nn.Module):
    def __init__(self):
        super().__init__()
        self.full, self.dec, self.head = full, br.decoder, br.head

    def forward(self, x):
        f = self.full.encoder(x)
        z = self.head(self.dec(f))
        no = torch.logsumexp(z[:, [0, 1]], 1)
        stand = torch.logsumexp(z[:, [HATCH, STOP]], 1)
        return self.full.segmentation_head(self.full.decoder(f)), park_logit(z)[:, None], (stand - no)[:, None]


m = Both().eval()
x = torch.randn(1, 3 + len(HINTS), 416, 416)
with torch.no_grad():
    a, b, _ = m(x)
    assert torch.allclose(a, full.eval()(x), atol=1e-4)
    assert torch.allclose(b[:, 0], park_logit(br.eval()(x)), atol=1e-4)
torch.onnx.export(m, (x,), dst, input_names=["image"], output_names=["logits", "parking", "hatch"],
                  dynamic_axes={"image": {2: "h", 3: "w"}, "logits": {2: "h", 3: "w"}, "parking": {2: "h", 3: "w"}, "hatch": {2: "h", 3: "w"}},
                  opset_version=17, dynamo=False)
print(dst, round(Path(dst).stat().st_size / 1e6, 1), "MB")
