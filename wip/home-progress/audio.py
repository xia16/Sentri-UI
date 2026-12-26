"""Optional macOS narrator. Input: JSON string array. Output: phrase -> audio data URL."""
from array import array
from base64 import b64encode
from hashlib import sha256
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import wave


cache = Path("/private/tmp") / f"sentri-brief-{os.getuid()}-samantha166-aac40"
cache.mkdir(mode=0o700, exist_ok=True)


def render(text):
    target = cache / (sha256(text.encode()).hexdigest() + ".m4a")
    if not target.exists():
        with tempfile.TemporaryDirectory(dir=cache) as folder:
            raw = Path(folder) / "voice.wav"
            clip = Path(folder) / "voice.m4a"
            subprocess.run(["/usr/bin/say", "-v", "Samantha", "-r", "166", "-o", raw,
                            "--data-format=LEI16@22050", "-f", "-"],
                           input=text.encode(), check=True, timeout=45)
            with wave.open(str(raw), "rb") as src:
                samples = array("h", src.readframes(src.getnframes()))
                if not samples or max(samples) < 200:
                    raise RuntimeError("Silent speech export. Run with access to macOS speech services.")
            subprocess.run(["/usr/bin/afconvert", "-f", "m4af", "-d", "aac", "-b",
                            "40000", "--no-filler", raw, clip], check=True, timeout=20)
            clip.replace(target)
    return "data:audio/mp4;base64," + b64encode(target.read_bytes()).decode("ascii")


if __name__ == "__main__":
    lines = json.load(sys.stdin)
    if not isinstance(lines, list) or not all(isinstance(t, str) and t.strip() for t in lines):
        raise ValueError("Expected an array of nonempty spoken strings")
    json.dump({t: render(t) for t in dict.fromkeys(lines)}, sys.stdout, ensure_ascii=False)
