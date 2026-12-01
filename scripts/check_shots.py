#!/usr/bin/env python3
"""Verify screenshots: correct size, not blank, has visual variety."""
from PIL import Image
import os, sys

SHOTS = "/home/z/my-project/shots"
issues = []
for name in sorted(os.listdir(SHOTS)):
    if not name.endswith(".png"):
        continue
    p = os.path.join(SHOTS, name)
    im = Image.open(p).convert("RGB")
    w, h = im.size
    # downsample for histogram
    small = im.resize((200, max(1, int(200 * h / w))))
    pixels = list(small.getdata())
    n = len(pixels)
    dark = sum(1 for px in pixels if sum(px) < 90) / n  # near-black
    bright = sum(1 for px in pixels if sum(px) > 600) / n  # near-white
    colorful = sum(1 for px in pixels if max(px) - min(px) > 40) / n  # saturation
    # orange-ish pixels (Swiggy brand)
    orange = sum(1 for px in pixels if px[0] > 140 and 60 < px[1] < 190 and px[2] < 120) / n
    print(f"{name:28s} {w}x{h}  dark={dark:.2f} bright={bright:.2f} colorful={colorful:.2f} orange={orange:.3f} size={os.path.getsize(p)//1024}KB")
    if w < 300 or h < 300:
        issues.append(f"{name}: too small {w}x{h}")
    if colorful < 0.02:
        issues.append(f"{name}: looks blank/monochrome (colorful={colorful:.3f})")
    if os.path.getsize(p) < 20000 and "mobile" not in name:
        issues.append(f"{name}: file suspiciously small")

if issues:
    print("\nISSUES:")
    for i in issues:
        print(" -", i)
    sys.exit(1)
print("\nAll screenshots OK")
