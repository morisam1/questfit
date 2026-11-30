# Download exercise images for the curated subset and convert to small WebP.
import json, os, sys, io, concurrent.futures as cf, urllib.request
from PIL import Image
RAW, OUT = sys.argv[1], sys.argv[2]
BASE = "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/"
ids = json.load(open(RAW))
jobs = []
for ex in ids:
    for i, p in enumerate(ex["images"][:2]):
        dst = os.path.join(OUT, f"{ex['id']}-{i}.webp")
        if not os.path.exists(dst):
            jobs.append((p, dst))
os.makedirs(OUT, exist_ok=True)
def go(job):
    p, dst = job
    for _ in range(3):
        try:
            data = urllib.request.urlopen(BASE + p, timeout=30).read()
            im = Image.open(io.BytesIO(data)).convert("RGB")
            im.thumbnail((420, 420))
            im.save(dst, "WEBP", quality=58, method=6)
            return None
        except Exception as e:
            err = e
    return f"{p}: {err}"
with cf.ThreadPoolExecutor(16) as pool:
    errs = [e for e in pool.map(go, jobs) if e]
print(len(jobs), "jobs,", len(errs), "errors"); print("\n".join(errs[:10]))
