"""Find where each phrase of a script starts in a recording, and write what render-short.mjs needs.

    align.py _takes/short-NAME-DATE.m4a

It writes short-NAME-DATE.webm, the recording from half a second before the first word to one second after the
last, and short-NAME-DATE.json with the time of each phrase. The pauses keep their lengths, and the breaths in
them are made quiet (breaths.py). A last phrase
with the mark data-silent is only shown, after the voice has ended. It prints each
place where the recording and the script differ, for a person to correct the script, since the captions come from it.
The speech recognition runs on this computer.
"""
import difflib
import json
import re
import subprocess
import sys
from pathlib import Path

import numpy as np
from breaths import clean, speech
from faster_whisper import WhisperModel

# The figure starts to move a little before its phrase is heard, as when a person pressed the key.
EARLY = 0.25
RATE = 16000
# How long after the last word a silent phrase appears, and how long it stays, in seconds.
AFTER, STAYS = 0.9, 3.2

take = Path(sys.argv[1])
name = re.match(r"short-([a-z]+)-", take.name)[1]
page = (Path(__file__).parent / "dev" / f"short-{name}.html").read_text(encoding="utf-8")
silent = re.search(r'data-step="(\d+)" data-silent>', page)
phrases = [" ".join(t.split()) for t in re.findall(r'data-step="\d+">(.*?)</span>', page, re.S)]


def plain(word: str) -> str:
    return re.sub(r"[^a-z0-9.]", "", word.lower()).strip(".")


raw = subprocess.run(
    ["ffmpeg", "-v", "error", "-i", str(take), "-af", "highpass=f=70,loudnorm=I=-16", "-ar", str(RATE), "-ac", "1", "-f", "f32le", "-"],
    capture_output=True, check=True,
).stdout
voice = np.frombuffer(raw, dtype=np.float32)
model = WhisperModel("small.en", device="cpu", compute_type="int8")
segments, _ = model.transcribe(voice, word_timestamps=True, condition_on_previous_text=False, vad_filter=True)
heard = [w for s in segments for w in s.words if plain(w.word)]
script = [(w, k) for k, p in enumerate(phrases, 1) for w in p.split()]

# The level of each 20 ms, and the pauses: where it stays 22 dB under the usual level of the voice.
FRAME = RATE // 50
frames = voice[: len(voice) // FRAME * FRAME].reshape(-1, FRAME)
level = 20 * np.log10(np.sqrt((frames**2).mean(axis=1)) + 1e-6)
quiet = level < np.percentile(level, 75) - 22


def voice_from(t: float) -> float:
    """Where the voice starts after the pause at t. The recognition lets the first word after a pause start up to a
    second too early."""
    i = max(0, int((t - 0.1) * 50))
    near = np.flatnonzero(quiet[i : i + 15])
    if not len(near):
        return t
    i += near[0]
    while i < len(quiet) and quiet[i : i + 4].any():
        i += 1
    return max(t, i / 50) if i / 50 - t < 2 else t


def voice_until(t: float) -> float:
    """Where the voice stops after t, which is followed by at least 0.5 s of quiet. The recognition lets the last
    word end up to a second too early."""
    i = int(t * 50)
    while i < len(quiet) and not quiet[i : i + 25].all():
        i += 1
    return i / 50


match = difflib.SequenceMatcher(None, [plain(w) for w, _ in script], [plain(w.word) for w in heard], autojunk=False)
at = {}
for kind, a, b, c, d in match.get_opcodes():
    if kind == "equal":
        at.update(zip(range(a, b), range(c, d)))
    else:
        where = heard[min(c, len(heard) - 1)].start
        print(f"{where:6.1f} s  script: {' '.join(w for w, _ in script[a:b]) or '-'}  |  heard: {' '.join(w.word.strip() for w in heard[c:d]) or '-'}")
print(f"{len(at)} of {len(script)} words found")

firsts = {}
for i, (_, k) in enumerate(script):
    firsts.setdefault(k, i)
starts = {}
for k, i in firsts.items():
    # The first word of a phrase may be one that the recognition got wrong, so the next two stand in for it.
    found = next((heard[at[j]].start - 0.25 * (j - i) for j in range(i, min(i + 3, len(script))) if j in at and script[j][1] == k), None)
    if found is None:
        sys.exit(f"phrase {k} was not found in the recording: {phrases[k - 1]}")
    starts[k] = voice_from(found)
if sorted(starts.values()) != list(starts.values()):
    sys.exit("the phrases were found out of order: was a part read twice?")

begin = max(0, heard[min(at.values())].start - 0.5)
end = min(len(voice) / RATE, voice_until(heard[max(at.values())].start) + (0.7 if silent else 1))
steps = [{"t": max(0, round(1000 * (t - EARLY - begin))), "step": k} for k, t in starts.items()]
length = end - begin
if silent:
    steps.append({"t": round(1000 * (length - 0.7 + AFTER)), "step": int(silent[1])})
    length += AFTER - 0.7 + STAYS
out = take.with_suffix(".json")
out.write_text(json.dumps({"duration": round(1000 * length), "clean": True, "steps": steps}, indent=2), encoding="utf-8")
sound = take.with_suffix(".cut.webm")
full = np.frombuffer(
    subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(take), "-af", "highpass=f=70", "-ar", "48000", "-ac", "1", "-f", "f32le", "-"], capture_output=True, check=True
    ).stdout,
    dtype=np.float32,
).astype(float)
# Only what is said for the video counts for the volume, and not what comes after the script.
spoken = [(a, b) for a, b in speech(voice) if b > begin and a < end]
quiet_pauses = clean(full, 48000, spoken)
subprocess.run(
    ["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", "48000", "-ac", "1", "-i", "-",
     "-af", f"atrim={begin:.3f}:{end:.3f},asetpts=PTS-STARTPTS,afade=t=out:st={end - begin - 0.2:.3f}:d=0.2,apad=whole_dur={length:.3f}", "-ac", "1", "-c:a", "libopus", "-b:a", "192k", str(sound)],
    input=quiet_pauses.astype(np.float32).tobytes(), check=True,
)
# The recording itself may be a .webm, so it is kept under another name.
if take.suffix == ".webm":
    take.rename(take.with_suffix(".whole.webm"))
sound.rename(take.with_suffix(".webm"))
for s in steps:
    print(f"{s['t'] / 1000:6.1f} s  {phrases[s['step'] - 1] if s['step'] <= len(phrases) else '(silent)'}")
