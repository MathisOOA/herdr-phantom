"""Synthesise the status bar's attention sounds (original, made here): an acid-jazz flavoured
electric piano. question: a quick rising arpeggio that lands on an open chord, like a question.
permission: two short punchy stabs on a lower minor chord, "da-DUM".

    python3 tools/make-sounds.py mods/phantom-status/sounds    (needs lame for the MP3s)
"""
import math, os, struct, subprocess, sys, wave

RATE = 44100

def hz(note):
    """MIDI note number -> frequency."""
    return 440 * 2 ** ((note - 69) / 12)

def epiano(f, t, decay):
    """A Rhodes-ish tone: a sine with a bell-like overtone that fades faster, a soft attack."""
    attack = min(1, t / 0.004)
    body = math.sin(2 * math.pi * f * t) * math.exp(-decay * t)
    bell = 0.35 * math.sin(2 * math.pi * f * 3.5 * t + 0.3 * math.sin(2 * math.pi * f * t)) * math.exp(-decay * 4 * t)
    return attack * (body + bell)

def render(events, length):
    """events: (start s, midi note, gain, decay); returns mono samples in -1..1."""
    out = [0.0] * int(RATE * length)
    for start, note, gain, decay in events:
        f = hz(note)
        for i in range(int(RATE * start), len(out)):
            out[i] += gain * epiano(f, i / RATE - start, decay)
    peak = max(abs(s) for s in out) or 1
    fade = int(RATE * 0.03)
    return [s / peak * 0.85 * min(1, (len(out) - i) / fade) for i, s in enumerate(out)]

def question():
    # D minor 9, rising: D4 F4 A4 C5, then the whole chord with E5 on top, left open.
    run = [(k * 0.055, n, 0.8, 7) for k, n in enumerate([62, 65, 69, 72])]
    chord = [(0.24, n, 0.55, 3.2) for n in [50, 62, 65, 69, 72, 76]]
    return render(run + chord, 1.0)

def permission():
    # A minor 7, low and punchy, twice: a short pickup then the hit.
    stab = lambda at, gain, decay: [(at, n, gain, decay) for n in [45, 57, 60, 64, 67]]
    return render(stab(0.0, 0.5, 14) + stab(0.16, 0.9, 5), 0.75)

def save(samples, path_wav):
    with wave.open(path_wav, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE)
        w.writeframes(b"".join(struct.pack("<h", int(s * 32767)) for s in samples))

def main():
    out = sys.argv[1]
    for name, make in (("question", question), ("permission", permission)):
        wav = os.path.join(out, f"{name}.wav")
        save(make(), wav)
        subprocess.run(["lame", "--quiet", "-q", "2", "-V", "4", wav, os.path.join(out, f"{name}.mp3")], check=True)
        os.remove(wav)
        print("made", name)

if __name__ == "__main__":
    main()
