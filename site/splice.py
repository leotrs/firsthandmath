"""Put a sentence that was said again in the place of the old one.

    splice.py TAKE AGAIN OLD_START OLD_END OUT

OLD_START and OLD_END are times in TAKE, in seconds, inside the pauses before and after the old sentence. The
pauses keep their lengths. The new sentence gets the volume and the color of the sound of the rest of TAKE, since a
phone is never held twice in the same way.
"""
import subprocess
import sys

import numpy as np
from scipy.signal import fftconvolve, firwin2, welch

RATE = 48000
FRAME = RATE // 50


def load(path: str) -> np.ndarray:
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ar", str(RATE), "-ac", "1", "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).astype(np.float64)


def levels(x: np.ndarray) -> np.ndarray:
    f = x[: len(x) // FRAME * FRAME].reshape(-1, FRAME)
    return 20 * np.log10(np.sqrt((f**2).mean(axis=1)) + 1e-7)


def spoken(x: np.ndarray) -> np.ndarray:
    """Which 20 ms of x are voice: at least 3 frames in a row within 25 dB of its usual level."""
    on = levels(x) > np.percentile(levels(x), 80) - 25
    for i in range(len(on)):
        if on[i] and not (on[max(0, i - 2) : i + 1].all() or on[i : i + 3].all() or on[max(0, i - 1) : i + 2].all()):
            on[i] = False
    return on


def span(x: np.ndarray) -> tuple[int, int]:
    at = np.flatnonzero(spoken(x))
    return at[0] * FRAME, (at[-1] + 1) * FRAME


def voice(x: np.ndarray) -> np.ndarray:
    return x[: len(x) // FRAME * FRAME].reshape(-1, FRAME)[spoken(x)].ravel()


take, again = load(sys.argv[1]), load(sys.argv[2])
a, b = int(float(sys.argv[3]) * RATE), int(float(sys.argv[4]) * RATE)
first, last = span(take[a:b])
new_first, new_last = span(again)
rest = np.concatenate([voice(take[:a]), voice(take[b:])])

# The color of the sound: the difference of the two voices in each range of pitch, smoothed, and at most 6 dB.
f, rest_power = welch(rest, RATE, nperseg=4096)
_, new_power = welch(voice(again), RATE, nperseg=4096)
points = np.geomspace(90, 12000, 18)
difference = np.array([10 * np.log10(rest_power[(f > p / 1.3) & (f < p * 1.3)].mean() / new_power[(f > p / 1.3) & (f < p * 1.3)].mean()) for p in points])
volume = np.median(difference)
color = np.clip(difference - volume, -6, 6)
print("color, dB:", " ".join(f"{p:.0f}:{d:+.1f}" for p, d in zip(points, color)))
taps = 2047
gains = 10 ** (np.concatenate([[color[0]], color, [color[-1]]]) / 20)
filtered = fftconvolve(again, firwin2(taps, [0, *points, RATE / 2], gains, fs=RATE), mode="same")
new = filtered * np.sqrt((rest**2).mean() / (voice(filtered) ** 2).mean())
# A little of the pause around the sentence, so that no sound is cut off.
before, after = int(0.06 * RATE), int(0.2 * RATE)
piece = new[max(0, new_first - before) : new_last + after]
left, right = take[: a + first - before], take[a + last + after :]


def joined(x: np.ndarray, y: np.ndarray) -> np.ndarray:
    n = int(0.04 * RATE)
    ramp = np.linspace(0, 1, n)
    return np.concatenate([x[:-n], x[-n:] * (1 - ramp) + y[:n] * ramp, y[n:]])


out = joined(joined(left, piece), right)
peak = np.abs(out).max()
print(f"old sentence {(last - first) / RATE:.2f} s, new {(new_last - new_first) / RATE:.2f} s, volume {volume:+.1f} dB, whole {len(take) / RATE:.1f} to {len(out) / RATE:.1f} s, peak {peak:.2f}")
out /= max(1, peak / 0.98)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(RATE), "-ac", "1", "-i", "-", "-c:a", "aac", "-b:a", "256k", sys.argv[5]], input=out.astype(np.float32).tobytes(), check=True)
