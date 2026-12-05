"""Records every line the coach can say with Kokoro, an open-weight
text-to-speech model, so the app speaks with a natural voice instead of the
phone's robotic built-in one.

Writes public/voice/<voice>/<id>.m4a and public/voice/<voice>/lines.json
(sentence -> file) for every voice the app offers (see COACH_VOICES in
src/settings.js).
Only new or changed lines are recorded; files nobody uses are removed.

Setup (once, outside the repo):
  python3 -m venv venv && venv/bin/pip install kokoro-onnx soundfile
  download kokoro-v1.0.onnx and voices-v1.0.bin from
  https://github.com/thewh1teagle/kokoro-onnx/releases (model-files-v1.0)

Run (macOS, needs afconvert):
  KOKORO_DIR=<folder with the model files> venv/bin/python scripts/make-voice.py

espeak-ng (used for pronunciation) fails on long folder paths: if it cannot
find its data, link the espeak-ng-data folder of the espeakng_loader package
to ~/.cache/espeak-ng-data and set ESPEAK_DATA_PATH=~/.cache.
"""

import hashlib
import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

# App name -> Kokoro voice
VOICES = {"heart": "af_heart", "michael": "am_michael"}
SPEED = float(os.environ.get("SPEED", "0.95"))
BITRATE = 48000

ROOT = Path(__file__).resolve().parent.parent
VOICE_DIR = ROOT / "public" / "voice"


def line_key(sentence):
    # Same as lineKey() in src/voice-lines.js
    key = sentence.strip().lower().rstrip(".!?")
    return " ".join(key.split())


def trim(samples, rate):
    # Cut the silence before and after the words, so counts come on time.
    loud = np.where(np.abs(samples) > 0.01)[0]
    if len(loud) == 0:
        return samples
    start = max(0, loud[0] - int(0.03 * rate))
    end = min(len(samples), loud[-1] + int(0.08 * rate))
    return samples[start:end]


def main():
    model_dir = Path(os.environ.get("KOKORO_DIR", "."))
    lines = json.loads(subprocess.check_output(["node", str(ROOT / "scripts" / "voice-lines.mjs")]))
    kokoro = Kokoro(str(model_dir / "kokoro-v1.0.onnx"), str(model_dir / "voices-v1.0.bin"))
    for name, voice in VOICES.items():
        record(kokoro, lines, voice, VOICE_DIR / name)


def record(kokoro, lines, voice, out):
    out.mkdir(parents=True, exist_ok=True)
    manifest = {}
    made = 0
    with tempfile.TemporaryDirectory() as tmp:
        for i, sentence in enumerate(lines):
            name = hashlib.sha1(f"{voice}|{SPEED}|{sentence}".encode()).hexdigest()[:12] + ".m4a"
            manifest[line_key(sentence)] = name
            target = out / name
            if target.exists():
                continue
            samples, rate = kokoro.create(sentence, voice=voice, speed=SPEED, lang="en-us")
            wav = Path(tmp) / "line.wav"
            sf.write(wav, trim(samples, rate), rate)
            subprocess.run(["afconvert", "-f", "m4af", "-d", "aac", "-b", str(BITRATE), str(wav), str(target)], check=True)
            made += 1
            if made % 50 == 0:
                print(f"{i + 1}/{len(lines)}", file=sys.stderr)

    used = set(manifest.values())
    removed = 0
    for file in out.glob("*.m4a"):
        if file.name not in used:
            file.unlink()
            removed += 1

    data = {"voice": voice, "speed": SPEED, "lines": dict(sorted(manifest.items()))}
    (out / "lines.json").write_text(json.dumps(data, indent=0) + "\n")
    print(f"{voice}: {len(lines)} lines, {made} recorded, {removed} removed", file=sys.stderr)


if __name__ == "__main__":
    main()
