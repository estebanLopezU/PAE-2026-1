"""Auditoría de un video: duración, pistas, volumen y hoja de cuadros en cada paso narrado."""
import json, re, subprocess, sys
from pathlib import Path
import imageio_ffmpeg

FF = imageio_ffmpeg.get_ffmpeg_exe()
BASE = Path(__file__).parent


def info(mp4):
    e = subprocess.run([FF, "-i", str(mp4), "-af", "volumedetect", "-f", "null", "-"], capture_output=True, text=True).stderr
    dur = re.search(r"Duration: (\d+):(\d+):([\d.]+)", e).groups()
    return {
        "duracion": int(dur[1]) * 60 + float(dur[2]),
        "video": bool(re.search(r"Video: h264", e)),
        "audio": bool(re.search(r"Audio: aac", e)),
        "vol_medio": float(re.search(r"mean_volume: ([-\d.]+)", e).group(1)),
        "vol_max": float(re.search(r"max_volume: ([-\d.]+)", e).group(1)),
        "mb": round(mp4.stat().st_size / 1e6, 2),
    }


def hoja(mp4, aud, out):
    tiempos = [p["t"] + 2.5 for p in aud["pasos"]]
    frames = []
    for i, t in enumerate(tiempos):
        f = out.parent / f"_f{i:02d}.jpg"
        subprocess.run([FF, "-y", "-ss", f"{t:.2f}", "-i", str(mp4), "-frames:v", "1", "-vf", "scale=640:-1", str(f)], capture_output=True)
        if f.exists():
            frames.append(f)
    cols = 3
    entradas = sum([["-i", str(f)] for f in frames], [])
    n = len(frames)
    filas = (n + cols - 1) // cols
    layout = "|".join(f"{(i % cols) * 640}_{(i // cols) * 360}" for i in range(n))
    fc = "".join(f"[{i}:v]" for i in range(n)) + f"xstack=inputs={n}:layout={layout}:fill=black"
    if n == 1:
        fc = "[0:v]null"
    subprocess.run([FF, "-y", *entradas, "-filter_complex", fc, "-frames:v", "1", "-q:v", "4", str(out)], capture_output=True)
    for f in frames:
        f.unlink()


if __name__ == "__main__":
    for slug in sys.argv[2:]:
        mp4 = Path(sys.argv[1]) / f"{slug}.mp4"
        aud = json.loads((BASE / "auditoria" / f"{slug}.json").read_text(encoding="utf-8"))
        i = info(mp4)
        hoja(mp4, aud, BASE / "auditoria" / f"{slug}.jpg")
        faltan = [(p["t"], p["faltan"]) for p in aud["pasos"] if p["faltan"]]
        print(json.dumps({"slug": slug, **i, "pasos": len(aud["pasos"]), "error": aud["error"], "faltan": faltan}, ensure_ascii=False))
