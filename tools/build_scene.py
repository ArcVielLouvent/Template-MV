"""Bangun layer parallax, mask air, titik debu, dan tekstur kabut dari cover + peta kedalaman.
Pakai:  python3 tools/build_scene.py <cover.png> <depth.npy> <out_dir>
"""
import json, sys
import numpy as np, cv2

cover_p, depth_p, out = sys.argv[1], sys.argv[2], sys.argv[3]
img = cv2.imread(cover_p)
H, W = img.shape[:2]
d = np.load(depth_p).astype(np.float32)
d = cv2.resize(d, (W, H), interpolation=cv2.INTER_CUBIC)
d = cv2.GaussianBlur(d, (0, 0), 1.0)

T = [0.45, 1.25, 3.6]  # batas antar-layer: jauh | tengah | dekat | terdekat

def inpaint_plate(mask, dil=7):
    m = cv2.dilate(mask.astype(np.uint8) * 255, np.ones((dil, dil), np.uint8))
    s = 4
    small = cv2.resize(img, (W // s, H // s), interpolation=cv2.INTER_AREA)
    ms = cv2.resize(m, (W // s, H // s), interpolation=cv2.INTER_NEAREST)
    fill = cv2.inpaint(small, ms, 6, cv2.INPAINT_TELEA)
    fill = cv2.resize(fill, (W, H), interpolation=cv2.INTER_CUBIC)
    a = cv2.GaussianBlur(m.astype(np.float32) / 255, (0, 0), 1.5)[..., None]
    return (img * (1 - a) + fill * a).astype(np.uint8)

def alpha_for(mask):
    # sedikit erode agar piksel pinggir campuran tidak ikut, lalu feather halus
    m = cv2.erode(mask.astype(np.uint8) * 255, np.ones((3, 3), np.uint8))
    return np.clip(cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.1), 0, 255).astype(np.uint8)

masks = [d > t for t in T]
# L0: plate belakang penuh (area yang lebih dekat diisi inpaint)
cv2.imwrite(f"{out}/l0.jpg", inpaint_plate(masks[0]), [cv2.IMWRITE_JPEG_QUALITY, 96])
# L1..L3: RGBA
for i in range(3):
    color = inpaint_plate(masks[i + 1]) if i < 2 else img
    rgba = cv2.cvtColor(color, cv2.COLOR_BGR2BGRA)
    rgba[..., 3] = alpha_for(masks[i])
    cv2.imwrite(f"{out}/l{i+1}.png", rgba)

# Mask air (genangan), feather lembut
water = np.zeros((H, W), np.uint8)
polys = [
    [(0, 668), (300, 655), (470, 668), (560, 700), (650, H), (0, H)],
    [(880, 724), (1000, 652), (1250, 642), (W, 700), (W, H), (780, H)],
]
for p in polys:
    cv2.fillPoly(water, [np.array(p, np.int32)], 255)
water = cv2.GaussianBlur(water, (0, 0), 6)
cv2.imwrite(f"{out}/water_mask.png", np.dstack([np.full_like(water, 255)] * 3 + [water]))

# Mask sinar: poligon tangan x kecerahan lokal
gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255
g = cv2.GaussianBlur(gray, (0, 0), 6)
poly = np.zeros((H, W), np.uint8)
for p in [
    [(300, 110), (600, 160), (1000, 430), (1000, 600), (700, 610), (440, 410)],
    [(30, 260), (125, 250), (330, 570), (190, 570)],
]:
    cv2.fillPoly(poly, [np.array(p, np.int32)], 255)
poly = cv2.GaussianBlur(poly, (0, 0), 25).astype(np.float32) / 255
sm = lambda x, a, b: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
wgt = poly * sm(g, 0.28, 0.5) * (1 - 0.85 * sm(g, 0.9, 0.97))
wgt *= (d < 4.5)
cv2.imwrite(f"{out}/beam_mask.png", (wgt * 255).astype(np.uint8))

# Titik debu: rejection sampling dari bobot sinar
rng = np.random.default_rng(7)
motes = []
while len(motes) < 420:
    x, y = rng.integers(0, W), rng.integers(0, H)
    if rng.random() < wgt[y, x]:
        z = float(np.clip(d[y, x] / 4.0, 0, 1))
        motes.append({
            "x": round(x / W, 4), "y": round(y / H, 4),
            "z": round(z, 3),
            "r": round(float(rng.uniform(0.7, 2.3)), 2),
            "a": round(float(rng.uniform(0.35, 0.95)) * float(min(1, wgt[y, x] * 1.4)), 3),
            "ph": round(float(rng.uniform(0, 6.283)), 3),
            "sp": round(float(rng.uniform(0.6, 1.5)), 3),
            "ax": round(float(rng.uniform(6, 26)), 1),
            "ay": round(float(rng.uniform(4, 18)), 1),
        })
json.dump(motes, open(f"{out}/motes.json", "w"))

# Kabut: noise berlapis, ubin mulus horizontal (wrap), 2 tekstur
def fog_tex(seed, w=2048, h=512, scales=((6, 2), (12, 3), (24, 5))):
    r = np.random.default_rng(seed)
    acc = np.zeros((h, w), np.float32)
    for k, (fx, fy) in enumerate(scales):
        n = r.random((fy * 2, fx)).astype(np.float32)
        n = np.tile(n, (1, 3))
        n = cv2.resize(n, (w * 3, h), interpolation=cv2.INTER_CUBIC)[:, w:2 * w]
        acc += n / (2 ** k)
    acc = (acc - acc.min()) / (acc.max() - acc.min())
    acc = np.clip((acc - 0.35) / 0.5, 0, 1)
    # tepi atas/bawah memudar
    v = np.linspace(0, 1, h)[:, None]
    acc *= np.sin(np.pi * v) ** 1.5
    return (acc * 255).astype(np.uint8)
def save_fog(p, g):
    cv2.imwrite(p, np.dstack([np.full_like(g, 255)] * 3 + [g]))
save_fog(f"{out}/fog_a.png", fog_tex(11))
save_fog(f"{out}/fog_b.png", fog_tex(29, scales=((4, 2), (9, 3), (18, 4))))
print("selesai", W, H, len(motes), "mote")
