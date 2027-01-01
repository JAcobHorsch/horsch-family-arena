"""Records what everyone says, with VoxCPM2 (free, Apache 2.0). Only makes what isn't there yet.

    node tools/voices/lines.mjs > lines.json
    python tools/voices/record.py lines.json [who ...]

Needs `pip install voxcpm soundfile` and ffmpeg. Without a graphics card, VOXCPM_MODEL has to point at a
copy of the model with "dtype": "float32" in its config.json, and a line takes up to a minute.
Nobody's real voice is copied: cast.json describes each voice, the model makes up a sample of it once
(samples/<who>.wav), and every line is spoken in that. Delete a recording and give another SEED to redo it.
"""
import json, os, subprocess, sys, time
from pathlib import Path

import librosa
import numpy as np
import soundfile
import torch
from voxcpm import VoxCPM

HERE = Path(__file__).parent
OUT = HERE.parent.parent / "voices"
CAST = json.loads((HERE / "cast.json").read_text())
SEED = int(os.environ.get("SEED", "0"))
LOUDNESS = 0.1

lines, only = json.loads(Path(sys.argv[1]).read_text()), sys.argv[2:]
model = VoxCPM.from_pretrained(os.environ.get("VOXCPM_MODEL", "openbmb/VoxCPM2"), load_denoiser=False, optimize=False)
rate = model.tts_model.sample_rate


def make(seed, **options):
    torch.manual_seed(seed)
    sound = np.asarray(model.generate(inference_timesteps=int(os.environ.get("STEPS", "10")), cfg_value=2.0, **options), dtype=np.float32)
    heard = np.flatnonzero(np.abs(sound) > 0.01)
    return sound[max(0, heard[0] - rate // 20) : heard[-1] + rate // 8] if len(heard) else sound


def pitch(sound):
    f, _, _ = librosa.pyin(librosa.resample(sound, orig_sr=rate, target_sr=16000), fmin=55, fmax=700, sr=16000, frame_length=1024, hop_length=512)
    return float(np.nanmedian(f)) if np.isfinite(f).any() else 0.0


def sample(who):
    """The model doesn't always listen to the description, so it gets a few tries to land in the right pitch range."""
    path, c = HERE / "samples" / f"{who}.wav", CAST[who]
    if not path.exists():
        path.parent.mkdir(exist_ok=True)
        low, high, best = *c["hz"], None
        for seed in range(c.get("seed", 7), c.get("seed", 7) + 6):
            sound = make(seed, text=f"({c['voice']}){c['sample']}")
            hz = pitch(sound)
            off = max(low - hz, hz - high, 0)
            print("TRY", who, seed, round(hz), f"{len(sound) / rate:.1f}s", flush=True)
            if best is None or off < best[0]:
                best = (off, sound, hz)
            if not off:
                break
        soundfile.write(path, best[1], rate)
        print("SAMPLE", who, round(best[2]), c["hz"], flush=True)
    return str(path)


for who in only or CAST:
    sample(who)
if os.environ.get("SAMPLES_ONLY"):
    sys.exit()
for number, line in enumerate(lines, 1):
    path, c = OUT / line["file"], CAST[line["who"]]
    if path.exists() or (only and line["who"] not in only):
        continue
    started = time.time()
    style = c.get("styles", {}).get(line["kind"], c["style"])
    sound = make(c.get("seed", 7) + SEED, text=f"({style}){line['said']}", reference_wav_path=sample(line["who"]))
    sound = np.clip(sound * LOUDNESS / max(1e-4, float(np.sqrt(np.mean(sound**2)))), -1, 1)
    path.parent.mkdir(parents=True, exist_ok=True)
    half_done = path.with_suffix(".part")
    speed = ["-af", f"asetrate={rate * c['pitch']:.0f},aresample=44100"] if c.get("pitch") else ["-ar", "44100"]
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(rate), "-ac", "1", "-i", "-", *speed, "-b:a", "56k", "-f", "mp3", str(half_done)], input=sound.tobytes(), check=True)
    half_done.rename(path)
    print(f"DONE {number}/{len(lines)} {len(sound) / rate:.1f}s in {time.time() - started:.0f}s {line['file']}", flush=True)
print("finished", flush=True)
