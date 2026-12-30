"""Original score of the films, synthesised here: a mallet and piano-like lead over warm pads and soft
percussion, with one gentle lift. Usage: python3 score.py out.wav [events.json] (numpy). Without events it
scores the learning film from learn/timeline.js."""
import json, re, sys, wave
from pathlib import Path
import numpy as np


def learning_events():
    """Where the learning film clicks, types and answers, in seconds of its timeline."""
    text = (Path(__file__).parent / "learn/timeline.js").read_text()
    cues = {k: float(v) for k, v in re.findall(r"^\s*(\w+): ([\d.]+),", text, re.M)}
    s, w, h, d, q, r = (cues[k] for k in ("sentence", "word", "shadow", "dictation", "quiz", "review"))
    return {
        "total": cues["total"],
        "end": cues["end"],
        "calm": cues["transcript"] - .1,
        # The eleven screens gather.
        "lift": [cues["burst"] - .4, s + 4.8],
        "climb": [cues["glide"] + 1.2 + i * .65 for i in range(10)],
        "taps": [cues["click"], s + 3.95, s + 4.65, s + 5.65, w + 1.05, w + 3.35, h + 1.75, h + 5.2,
                 d + 1.25, d + 3.4, q + 2.3, r + 2.4, r + 5.0],
        "chimes": [w + 3.45, q + 2.45, r + 5.1],
        "typing": [1.3 + i * .1 for i in range(15)],
    }


EVENTS = json.loads(Path(sys.argv[2]).read_text()) if len(sys.argv) > 2 else learning_events()
R, DUR = 48000, EVENTS["total"]
N = int(DUR * R)
MUSIC = np.zeros((2, N + R * 6))
rng = np.random.default_rng(11)
BEAT = 0.6  # 100 bpm
freq = lambda m: 440 * 2 ** ((m - 69) / 12)
times = lambda d: np.arange(int(d * R)) / R

def add(sig, at, gain=1.0, pan=0.5):
    i = max(0, int(at * R))
    n = min(len(sig), MUSIC.shape[1] - i)
    MUSIC[0, i:i + n] += sig[:n] * gain * np.cos(pan * np.pi / 2)
    MUSIC[1, i:i + n] += sig[:n] * gain * np.sin(pan * np.pi / 2)

def band(x, low, high):
    s = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / R)
    s *= 1 / (1 + (f / high) ** 4) * (1 - 1 / (1 + (f / max(low, 1)) ** 4))
    return np.fft.irfft(s, len(x))

def mallet(m, d=1.4):
    t = times(d); f = freq(m)
    tone = np.sin(2 * np.pi * f * t) * np.exp(-4.5 * t) + .22 * np.sin(2 * np.pi * 3.93 * f * t) * np.exp(-18 * t) + .08 * np.sin(2 * np.pi * 9.2 * f * t) * np.exp(-40 * t)
    return tone * np.minimum(1, t / .004) * np.minimum(1, (d - t) / .05)

def keys(m, d=2.2):
    t = times(d); f = freq(m); out = 0
    for k, g in ((1, 1), (2, .45), (3, .2), (4, .1), (5, .05)):
        out = out + g * np.sin(2 * np.pi * f * k * (1 + .0004 * k * k) * t) * np.exp(-(1.6 + .9 * k) * t)
    return out * np.minimum(1, t / .006) * np.minimum(1, (d - t) / .1)

def pad(m, d, a=.8, r=1.0):
    t = times(d); f = freq(m); out = 0
    for x in (-.003, .003):
        out = out + sum(np.sin(2 * np.pi * f * (1 + x) * k * t + k * x * 900) / k ** 2 for k in (1, 2, 3, 4))
    return out / 2 * np.minimum(1, t / a) * np.minimum(1, (d - t) / r)

def kick(d=.45):
    t = times(d); return np.sin(2 * np.pi * (52 * t + 45 * (1 - np.exp(-28 * t)) / 28)) * np.exp(-9 * t) * np.minimum(1, t / .004)

def shaker(d=.11):
    t = times(d); return band(rng.standard_normal(len(t)), 5000, 11000) * np.sin(np.pi * t / d) ** 2

def brush(d=.25):
    t = times(d); return band(rng.standard_normal(len(t)), 900, 5000) * np.exp(-18 * t) * np.minimum(1, t / .01)

def tap(d=.05):
    t = times(d); return (np.sin(2 * np.pi * 1150 * t) + .3 * band(rng.standard_normal(len(t)), 2000, 6000)) * np.exp(-130 * t)

def swell(d=1.8):
    t = times(d); x = t / d
    return band(rng.standard_normal(len(t)), 2500, 9000) * x ** 2 * np.minimum(1, (d - t) / .06)

# C major, four bars each: I - vi - IV - V (add9 colours).
CHORDS = [(48, [60, 64, 67, 74]), (45, [57, 60, 64, 71]), (41, [57, 60, 65, 69]), (43, [59, 62, 67, 71])]
MELODY = [[0, 2, 1, 3, 2, 1], [1, 0, 2, 3, 1, 2], [2, 3, 1, 0, 2, 3], [3, 2, 0, 1, 3, 2]]
STEPS = [0, 1.5, 2, 3, 4.5, 6]  # half beats within a bar of eight
BAR = 4 * BEAT
end = EVENTS["end"]
lift_from, lift_to = EVENTS["lift"]
bar = 0
while bar * BAR < end - .1:
    at = bar * BAR
    root, chord = CHORDS[bar % 4]
    lifted = lift_from <= at < lift_to
    calm = at < EVENTS["calm"]
    for i, m in enumerate(chord[:3]):
        add(pad(m - 12, BAR + .5), at, .05 + (.02 if lifted else 0), .3 + .2 * i)
    add(keys(root), at, .22); add(keys(root + 7, 1.4), at + 2 * BEAT, .1, .45)
    for m in chord[:3]:
        add(keys(m, 1.6), at + BEAT, .045, .4); add(keys(m, 1.6), at + 3 * BEAT, .04, .6)
    for i, step in enumerate(STEPS):
        note = chord[MELODY[bar % 4][i]] + 12
        add(mallet(note), at + step * BEAT / 2, .17 if i in (0, 3) else .12, .35 + .06 * i)
        if lifted:
            add(mallet(note + 12, 1.0), at + step * BEAT / 2, .05, .7 - .06 * i)
    if not calm:
        for b in range(4):
            if b in (0, 2):
                add(kick(), at + b * BEAT, .3 if lifted else .22)
            else:
                add(brush(), at + b * BEAT, .09, .55)
            add(shaker(), at + (b + .5) * BEAT, .05, .7); add(shaker(), at + b * BEAT, .025, .65)
    bar += 1
# The lift.
burst = lift_from + .4
add(swell(), burst - 1.7, .1)
for i, m in enumerate((60, 64, 67, 72, 76, 79)):
    add(mallet(m + 12, 2.0), burst + .09 * i, .11, .2 + .12 * i)
for m in (48, 55, 64, 72):
    add(pad(m, 3.0, 1.0, 1.5), burst, .05)
# A soft note as each language comes, climbing towards the lift.
for i, (at, m) in enumerate(zip(EVENTS.get("climb", []), (72, 74, 76, 79, 81, 84, 86, 88, 91, 93))):
    add(mallet(m, .7), at + .08, .07, .25 + .05 * i); add(tap(), at, .06)
# Soft taps where the pointer clicks, and a small bell when an answer is checked.
for at in EVENTS["taps"]:
    add(tap(), at, .12)
for at in EVENTS["chimes"]:
    add(mallet(84, 1.0), at, .08, .55); add(mallet(91, 1.0), at + .1, .06, .6)
for at in EVENTS["typing"]:
    add(tap(), at, .04 * (.8 + .4 * rng.random()))
# Home chord under the last line.
for i, m in enumerate((48, 55, 60, 64, 67, 72)):
    add(keys(m, 3.4), end + .1 + .04 * i, .11, .25 + .1 * i)
for i, m in enumerate((72, 76, 79, 84)):
    add(mallet(m, 2.4), end + .3 + .15 * i, .11, .35 + .1 * i)
add(pad(60, DUR - end, .6, 1.6), end, .06); add(pad(64, DUR - end, .6, 1.6), end, .05)

dry = MUSIC[:, :N].copy()
for delay, g in ((.11, .16), (.19, .12), (.31, .09), (.47, .06)):
    k = int(delay * R); e = np.zeros_like(dry); e[:, k:] = dry[::-1, :-k]; dry += e * g
x = np.stack([band(c, 35, 13000) for c in dry])
t = np.arange(N) / R
x *= np.minimum(1, t / .3) * np.minimum(1, (DUR - t) / 1.5)

def loudness(x):
    """ITU-R BS.1770 integrated loudness at 48 kHz."""
    def biquad(x, b, a):
        n = x.shape[1] * 2; z = np.exp(-2j * np.pi * np.fft.rfftfreq(n))
        H = (b[0] + b[1] * z + b[2] * z * z) / (a[0] + a[1] * z + a[2] * z * z)
        return np.fft.irfft(np.fft.rfft(x, n) * H, n)[:, :x.shape[1]]
    y = biquad(x, [1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, .73248077421585])
    y = biquad(y, [1, -2, 1], [1, -1.99004745483398, .99007225036621])
    L = lambda p: -.691 + 10 * np.log10(p + 1e-12)
    blocks = [np.mean(y[:, i:i + 19200] ** 2, axis=1).sum() for i in range(0, y.shape[1] - 19200 + 1, 4800)]
    gated = [p for p in blocks if L(p) > -70]
    return L(np.mean([p for p in gated if L(p) > L(np.mean(gated)) - 10]))

def limit(x, ceiling=.76):
    """Holds the peaks under the ceiling with a gain that moves over a few milliseconds."""
    need = np.minimum(1, ceiling / (np.abs(x).max(axis=0) + 1e-9))
    w = 240
    floor = np.lib.stride_tricks.sliding_window_view(np.pad(need, w, constant_values=1), 2 * w + 1).min(axis=1)
    gain = np.convolve(np.pad(floor, w, mode="edge"), np.ones(2 * w + 1) / (2 * w + 1), "valid")
    return x * np.minimum(gain, need)

for _ in range(4):
    x = limit(x * 10 ** ((-17 - loudness(x)) / 20))
with wave.open(sys.argv[1], "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(R)
    w.writeframes((x.T * 32767).astype("<i2").tobytes())
