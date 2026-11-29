"""The surface model with its parking branch as one ONNX model for the browser (Bára 20. 11. 2026): input "image" as
export.py, outputs "logits" (the five kinds, unchanged) and "parking" (the branch's logit per pixel, park_branch.py).
    python evaluation/ai-segmentation/export_park.py map5-3 park-b1 <out.onnx>
"""
import sys
from pathlib import Path
import json
import torch
sys.path.insert(0, str(Path(__file__).parent))
from train import build, HINTS, KINDS5
from park_branch import Branch

RUNS = Path("/Users/barasoukupova/streetdesign/data/ai-seg/runs")
base, branch, dst = sys.argv[1:4]
meta = json.loads((RUNS / base / "metrics.json").read_text())
full = build(meta["model"], pretrained=False, channels=3 + len(HINTS), classes=len(KINDS5))
full.load_state_dict(torch.load(RUNS / base / "model.pt", map_location="cpu"))
br = Branch(base)
br.load_state_dict(torch.load(RUNS / branch / "branch.pt", map_location="cpu"), strict=False)


class Both(torch.nn.Module):
    def __init__(self):
        super().__init__()
        self.full, self.dec, self.head = full, br.decoder, br.head

    def forward(self, x):
        f = self.full.encoder(x)
        return self.full.segmentation_head(self.full.decoder(f)), self.head(self.dec(f))


m = Both().eval()
x = torch.randn(1, 3 + len(HINTS), 416, 416)
with torch.no_grad():
    a, b = m(x)
    assert torch.allclose(a, full.eval()(x), atol=1e-4)
    assert torch.allclose(b[:, 0], br.eval()(x), atol=1e-4)
torch.onnx.export(m, (x,), dst, input_names=["image"], output_names=["logits", "parking"],
                  dynamic_axes={"image": {2: "h", 3: "w"}, "logits": {2: "h", 3: "w"}, "parking": {2: "h", 3: "w"}}, opset_version=17, dynamo=False)
print(dst, round(Path(dst).stat().st_size / 1e6, 1), "MB")
