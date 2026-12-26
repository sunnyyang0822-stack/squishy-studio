"""Generate deterministic local audio candidates for event integration."""
from pathlib import Path
import math, struct, wave
RATE = 32000
OUT = Path("assets/product-audio")
def tone(seconds, freq, level, decay):
    return [level * math.sin(2 * math.pi * freq * i / RATE) * math.exp(-i / (RATE * decay)) for i in range(int(seconds * RATE))]
def add(dst, src, offset):
    for i, value in enumerate(src):
        if offset + i < len(dst): dst[offset + i] += value
def write(name, events, duration):
    data = [0.0] * int(duration * RATE)
    for at, freq, level, decay, length in events: add(data, tone(length, freq, level, decay), int(at * RATE))
    peak = max(max(abs(v) for v in data), 1e-9)
    gain = min(0.82 / peak, 1.0)
    pcm = b"".join(struct.pack("<h", int(max(-1, min(1, v * gain)) * 32767)) for v in data)
    with wave.open(str(OUT / name), "wb") as wav:
        wav.setparams((1, 2, RATE, 0, "NONE", ""))
        wav.writeframes(pcm)
OUT.mkdir(parents=True, exist_ok=True)
write("wax-crack-generated-candidate.wav", [(0.04,2350,.78,.010,.052),(0.105,4100,.42,.006,.026),(0.168,3300,.35,.008,.031),(0.74,1750,.76,.014,.062),(0.818,3600,.40,.007,.029),(0.892,2850,.32,.009,.035),(1.54,1280,.72,.019,.085),(1.64,2380,.43,.012,.042),(1.73,1950,.32,.015,.051)], 2.25)
write("polish-crack-generated-candidate.wav", [(0.06,3900,.58,.006,.027),(0.112,5200,.33,.004,.018),(0.75,4300,.52,.006,.026),(0.818,5750,.30,.004,.016)], 1.15)
write("clay-deform-generated-candidate.wav", [(0.0,135,.36,.42,.42),(0.2,235,.14,.18,.26)], .55)
write("marshmallow-deform-generated-candidate.wav", [(0.0,620,.20,.20,.34),(0.09,910,.10,.08,.19)], .48)
write("slow-rebound-generated-candidate.wav", [(0.0,110,.34,.55,.8),(0.28,170,.16,.34,.5)], 1.0)
