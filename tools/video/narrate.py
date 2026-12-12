"""Narration + muxing for the Secret Santa demo video.

    uv run narrate.py voice   -> out/narration/<scene>.mp3 and out/narration.json (durations)
    uv run narrate.py mux     -> combines out/raw.mp4 + narration (placed by out/timeline.json) into docs/demo.mp4

The text-to-speech key is read from the environment (TTS_API_KEY) and never written to disk here.
"""

from __future__ import annotations

import hashlib
import json
import os
import subprocess
import sys
from pathlib import Path

import httpx

HERE = Path(__file__).resolve().parent
OUT = HERE / "out"
CACHE = HERE / ".cache"
ROOT = HERE.parent.parent
SETTINGS = {"stability": 0.4, "similarity_boost": 0.8, "style": 0.3, "use_speaker_boost": True}


def duration(path: Path) -> float:
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
        check=True,
        capture_output=True,
        text=True,
    )
    return float(out.stdout.strip())


def voice() -> None:
    key = os.environ.get("TTS_API_KEY")
    if not key:
        sys.exit("Set TTS_API_KEY.")
    script = json.loads((HERE / "script.json").read_text())
    (OUT / "narration").mkdir(parents=True, exist_ok=True)
    CACHE.mkdir(exist_ok=True)
    scenes = []
    with httpx.Client(timeout=120) as client:
        for scene in script["scenes"]:
            h = hashlib.sha256(json.dumps([script["voice"], script["model"], SETTINGS, scene["say"]]).encode()).hexdigest()[:16]
            cached = CACHE / f"{scene['id']}-{h}.mp3"
            if not cached.exists():
                print(f"voicing {scene['id']} ...", flush=True)
                res = client.post(
                    f"https://api.elevenlabs.io/v1/text-to-speech/{script['voice']}",
                    params={"output_format": "mp3_44100_128"},
                    headers={"xi-api-key": key, "content-type": "application/json"},
                    json={"text": scene["say"], "model_id": script["model"], "voice_settings": SETTINGS},
                )
                if res.status_code != 200:
                    sys.exit(f"TTS failed for {scene['id']}: HTTP {res.status_code} {res.text[:300]}")
                cached.write_bytes(res.content)
            target = OUT / "narration" / f"{scene['id']}.mp3"
            target.write_bytes(cached.read_bytes())
            scenes.append({"id": scene["id"], "say": scene["say"], "file": str(target), "duration": round(duration(target), 3)})
    (OUT / "narration.json").write_text(json.dumps({"scenes": scenes}, indent=2))
    total = sum(s["duration"] for s in scenes)
    print(f"narration: {len(scenes)} scenes, {total:.1f}s of speech")


def mux() -> None:
    narration = {s["id"]: s for s in json.loads((OUT / "narration.json").read_text())["scenes"]}
    timeline = json.loads((OUT / "timeline.json").read_text())
    raw = OUT / "raw.mp4"
    total = float(timeline["total"])
    inputs = ["-i", str(raw)]
    filters = []
    labels = []
    for i, scene in enumerate(timeline["scenes"], start=1):
        n = narration[scene["id"]]
        inputs += ["-i", n["file"]]
        delay_ms = int(round((scene["start"] + scene["audioDelay"]) * 1000))
        filters.append(f"[{i}:a]aresample=44100,adelay={delay_ms}|{delay_ms}[a{i}]")
        labels.append(f"[a{i}]")
    filters.append(
        f"{''.join(labels)}amix=inputs={len(labels)}:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=11,apad,atrim=0:{total:.3f}[aout]"
    )
    fade_out = max(0.0, total - 0.9)
    target = ROOT / "docs" / "demo.mp4"
    target.parent.mkdir(exist_ok=True)
    cmd = [
        "ffmpeg", "-y", *inputs,
        "-filter_complex", ";".join(filters),
        "-map", "0:v", "-map", "[aout]",
        "-vf", f"fade=t=in:st=0:d=0.5,fade=t=out:st={fade_out:.3f}:d=0.9",
        "-c:v", "libx264", "-preset", "slow", "-crf", "24", "-tune", "animation", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "160k", "-ar", "44100",
        "-movflags", "+faststart", "-t", f"{total:.3f}",
        str(target),
    ]
    subprocess.run(cmd, check=True)
    size = target.stat().st_size / 1_000_000
    print(f"wrote {target} ({size:.1f} MB, {total:.1f}s)")


if __name__ == "__main__":
    {"voice": voice, "mux": mux}.get(sys.argv[1] if len(sys.argv) > 1 else "", lambda: sys.exit(__doc__))()
