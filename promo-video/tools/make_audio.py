# -*- coding: utf-8 -*-
"""Procedurally synthesize a 100 BPM, 139.2 s score for the promo film (no licensed audio)."""
import numpy as np, wave, os, json, struct

BASE = r"E:/work/Biomimetic_Butterfly/promo-video"
SR = 22050
DUR = 139.2
N = int(SR * DUR)
BPM = 100
BEAT = 60.0 / BPM  # 0.6 s
t = np.arange(N) / SR
rng = np.random.default_rng(20261227)
out = np.zeros(N, dtype=np.float64)

timeline = json.load(open(os.path.join(BASE, "src/timeline.json"), encoding="utf-8"))
scene_starts = [s["start"] / 30.0 for s in timeline["scenes"]]

# A minor-ish modal palette, one chord per 4 beats (2.4 s)
CHORDS = [
    [110.00, 164.81, 220.00, 261.63],  # Am
    [87.31, 130.81, 174.61, 220.00],   # F
    [130.81, 196.00, 261.63, 329.63],  # C
    [98.00, 146.83, 196.00, 246.94],   # G
]


def add(buf, start, sig):
    i = int(start * SR)
    if i < 0 or i >= N:
        return
    j = min(N, i + len(sig))
    buf[i:j] += sig[: j - i]


def env(len_s, decay):
    n = int(len_s * SR)
    return np.exp(-np.arange(n) / SR * decay)


# --- pad bed: chord per 4 beats, slow tremolo ---
for b in range(0, int(DUR / BEAT) + 1, 4):
    st = b * BEAT
    ch = CHORDS[(b // 4) % len(CHORDS)]
    length = min(4 * BEAT + 0.5, DUR - st)
    if length <= 0:
        continue
    n = int(length * SR)
    x = np.arange(n) / SR
    sig = np.zeros(n)
    for k, fq in enumerate(ch):
        sig += (0.055 / (k + 1)) * np.sin(2 * np.pi * fq * x + 0.3 * k)
        sig += (0.018 / (k + 1)) * np.sin(2 * np.pi * fq * 2.003 * x)
    trem = 0.72 + 0.28 * np.sin(2 * np.pi * 0.28 * x)
    fade = np.minimum(1, x / 0.35) * np.minimum(1, (length - x) / 0.5)
    add(out, st, sig * trem * np.maximum(0, fade))

# --- kick on every beat ---
klen = 0.32
kn = int(klen * SR)
kx = np.arange(kn) / SR
kick = 0.72 * np.sin(2 * np.pi * (62 - 24 * kx) * kx) * np.exp(-kx * 15)
kick += 0.16 * np.sin(2 * np.pi * 45 * kx) * np.exp(-kx * 9)
for b in range(int(DUR / BEAT) + 1):
    st = b * BEAT
    if st >= DUR:
        break
    amp = 1.0 if b % 4 == 0 else 0.68
    add(out, st, kick * amp)

# --- hats on half beats ---
hlen = 0.09
hn = int(hlen * SR)
hx = np.arange(hn) / SR
for b2 in range(int(DUR / (BEAT / 2)) + 1):
    st = b2 * BEAT / 2
    if st >= DUR:
        break
    noise = rng.normal(0, 1, hn)
    # crude high-pass
    hp = np.diff(np.concatenate([[0], noise]))
    hat = hp * np.exp(-hx * 55)
    add(out, st, 0.085 * hat * (1.0 if b2 % 2 else 0.6))

# --- bass line on beats 0 and 2 of each bar ---
for b in range(0, int(DUR / BEAT) + 1, 2):
    st = b * BEAT
    ch = CHORDS[(b // 4) % len(CHORDS)]
    fq = ch[0] / 2
    length = min(1.05, DUR - st)
    if length <= 0:
        continue
    n = int(length * SR)
    x = np.arange(n) / SR
    sig = 0.16 * (np.sin(2 * np.pi * fq * x) + 0.28 * np.sin(2 * np.pi * fq * 2 * x))
    sig *= np.exp(-x * 2.6) * np.minimum(1, x / 0.012)
    add(out, st, sig)

# --- arpeggio sparkle, eighth notes, pentatonic ---
ARP = [220.0, 261.63, 329.63, 392.0, 440.0, 523.25]
for i, st in enumerate(np.arange(0, DUR, BEAT / 2)):
    if st >= DUR:
        break
    fq = ARP[(i // 2 + (i % 3)) % len(ARP)]
    length = 0.26
    n = int(length * SR)
    x = np.arange(n) / SR
    sig = 0.035 * (np.sin(2 * np.pi * fq * x) + 0.4 * np.sin(2 * np.pi * fq * 2 * x))
    sig *= np.exp(-x * 16) * np.minimum(1, x / 0.004)
    add(out, st, sig * (0.55 + 0.45 * ((i // 8) % 2)))

# --- scene impacts (align with cuts) ---
for st in scene_starts[1:]:
    length = 1.5
    n = int(min(length, DUR - st) * SR)
    if n <= 0:
        continue
    x = np.arange(n) / SR
    sweep = 0.24 * np.sin(2 * np.pi * (160 + 900 * x) * x) * np.exp(-x * 3.2)
    air = 0.10 * rng.normal(0, 1, n) * np.exp(-x * 6)
    add(out, st, sweep + air)

# --- master: soft clip, fade, normalize ---
out = np.tanh(out * 1.15)
fi = np.minimum(1, t / 1.4)
fo = np.minimum(1, (DUR - t) / 2.4)
out *= np.maximum(0, np.minimum(fi, fo))
peak = np.max(np.abs(out))
out = out / peak * 0.86

pcm = (out * 32767).astype(np.int16)
os.makedirs(os.path.join(BASE, "public/audio"), exist_ok=True)
path = os.path.join(BASE, "public/audio/score.wav")
with wave.open(path, "wb") as w:
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())
print("saved", path, "bytes", os.path.getsize(path), "duration", DUR, "beats", int(DUR / BEAT))
