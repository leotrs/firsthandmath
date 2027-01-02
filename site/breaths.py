"""Make the breaths and the other sounds between the words quiet, and give the voice an even volume.

Speech detection (Silero, which comes with faster-whisper) finds where somebody speaks. Everywhere else the sound
goes down by QUIETER dB, with soft edges, and no time is cut. The voice gets one gain for the whole recording and
not a changing one, which would raise the breaths, and a limiter takes the few peaks.
"""
import numpy as np
from faster_whisper.vad import VadOptions, get_speech_timestamps

QUIETER = 26
# A word starts softly before the detection hears it, and ends softly after.
BEFORE, AFTER = 0.09, 0.13
# Seconds over which the sound goes up before a word and down after it.
UP, DOWN = 0.03, 0.08
# The average of the voice, in dB. With the limiter this gives about -16 LUFS.
LOUD = -15.3


def speech(voice: np.ndarray) -> list[tuple[float, float]]:
    """The times at which somebody speaks, in seconds. voice has 16000 samples a second."""
    level = np.percentile(np.abs(voice), 99.5)
    found = get_speech_timestamps((voice * 0.5 / level).astype(np.float32), VadOptions(threshold=0.45, min_speech_duration_ms=120, min_silence_duration_ms=160, speech_pad_ms=0))
    return [(s["start"] / 16000, s["end"] / 16000) for s in found]


def clean(sound: np.ndarray, rate: int, spoken: list[tuple[float, float]]) -> np.ndarray:
    gain = np.full(len(sound), -float(QUIETER))
    times = np.arange(len(sound)) / rate
    for a, b in spoken:
        a, b = a - BEFORE, b + AFTER
        i, j = max(0, int((a - UP) * rate)), min(len(sound), int((b + DOWN) * rate))
        t = times[i:j]
        rise = np.clip((t - (a - UP)) / UP, 0, 1)
        fall = np.clip(((b + DOWN) - t) / DOWN, 0, 1)
        gain[i:j] = np.maximum(gain[i:j], -QUIETER * (1 - np.minimum(rise, fall)))
    out = sound * 10 ** (gain / 20)
    heard = np.concatenate([out[int(a * rate) : int(b * rate)] for a, b in spoken])
    out *= 10 ** (LOUD / 20) / np.sqrt((heard**2).mean())
    return limited(out, rate)


def limited(x: np.ndarray, rate: int, top: float = 0.84) -> np.ndarray:
    """x with each peak above top brought down to it, by a gain that changes smoothly."""
    n = int(0.005 * rate)
    need = np.minimum(1, top / np.maximum(np.abs(x), 1e-9))
    pad = np.pad(need, n, constant_values=1)
    low = np.lib.stride_tricks.sliding_window_view(pad, 2 * n + 1).min(axis=1)
    smooth = np.convolve(np.pad(low, n, mode="edge"), np.hanning(2 * n + 1) / np.hanning(2 * n + 1).sum(), mode="valid")
    return x * np.minimum(smooth, need)
