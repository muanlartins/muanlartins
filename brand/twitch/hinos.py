# /// script
# requires-python = ">=3.11"
# dependencies = ["mido>=1.3"]
# ///
"""The Campeonato's anthems (2026-12-15, Luan: "adicionar hinos e músicas livres de direitos autorais, pra dar clima
de campeonato"): played by us, so the recording is ours and no Content ID owns it (the rule in
.claude/skills/estudio/pesquisa-memes.md: public-domain melodies, played here, never a downloaded recording).

  uv run brand/twitch/hinos.py [name…]       → public/stream/sons/torcida/hino-<name>.mp3

- "muanlartins": the channel's own, on its tune (gol.js's "muan-lar-TINS": sol, dó, MI), a march for brass, strings,
  timpani and choir.
- "alegria": Beethoven's Ode to Joy (1824), as a stadium march.
- "aleluia": the opening of Handel's Hallelujah chorus (16 bars) (Messiah, 1741), from the Mutopia Project's public-domain
  edition (mutopiaproject.org, HandelGF/hallelujah, combined-score.mid), its winds' voices sung by a choir here.
- "parabens": the birthday tune (Mildred and Patty Hill, 1893) for the Festa's birthday, by a band with a choir on "ah"
  and the room clapping: the melody is free, the Brazilian words (Berta Celeste, d. 1999) aren't, so nobody sings them.
  Goes to public/stream/festa/sons/tradicional.mp3; its beat is 0.5 s, the melody comes in 1.5 s in (aniversario.js).

Rendered by FluidSynth (Windows build, %LOCALAPPDATA%\\Programs\\fluidsynth) with MuseScore_General.sf2 (MIT, FluidR3's
heir), then cut, faded and set to -16 LUFS by ffmpeg, like the other sounds.
"""

import subprocess
import sys
import tempfile
import urllib.request
import zipfile
from pathlib import Path

import mido

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "scripts"))
from windows import PROGRAMS, to_windows  # noqa: E402

SITE = Path(__file__).resolve().parents[2]
OUT = SITE / "public" / "stream" / "sons" / "torcida"
FLUID = PROGRAMS / "fluidsynth"
FLUIDSYNTH = next(FLUID.glob("fluidsynth-*/bin/fluidsynth.exe"), None)
SOUNDFONT = FLUID / "MuseScore_General.sf2"
HALLELUJAH = "https://www.mutopiaproject.org/ftp/HandelGF/hallelujah/hallelujah-mids.zip"
TPB = 480  # ticks a beat

# General MIDI programs
TRUMPET, TROMBONE, TUBA, HORN, STRINGS, CONTRABASS, TIMPANI, CHOIR, GLOCKEN, BRASS = 56, 57, 58, 60, 48, 43, 47, 52, 9, 61
DRUMS = 9  # the drums' channel
BASS_DRUM, SNARE, CRASH, CRASH2 = 35, 38, 49, 57

NOTES = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}


def n(name: str) -> int:
    """'F#4' → MIDI note."""
    letter, rest = name[0], name[1:]
    shift = 0
    while rest and rest[0] in "#b":
        shift += 1 if rest[0] == "#" else -1
        rest = rest[1:]
    return NOTES[letter] + shift + (int(rest) + 1) * 12


class Score:
    """Notes on channels, in beats; written out as a type-1 MIDI file."""

    def __init__(self, bpm: float):
        self.bpm = bpm
        self.events: dict[int, list[tuple[float, int, int, int]]] = {}  # channel → (beat, kind 0 off 1 on, note, vel)
        self.programs: dict[int, int] = {}
        self.volumes: dict[int, int] = {}

    def instrument(self, ch: int, program: int, volume: int = 100):
        self.programs[ch] = program
        self.volumes[ch] = volume

    def note(self, ch: int, beat: float, dur: float, note: int | str, vel: int = 90):
        k = n(note) if isinstance(note, str) else note
        ev = self.events.setdefault(ch, [])
        ev.append((beat, 1, k, vel))
        ev.append((beat + dur * 0.96, 0, k, 0))

    def chord(self, ch: int, beat: float, dur: float, notes, vel: int = 80):
        for k in notes:
            self.note(ch, beat, dur, k, vel)

    def line(self, ch: int, beat: float, notes: list[tuple[str | None, float]], vel: int = 95) -> float:
        """A melody: (note or None for a rest, beats) pairs from `beat`; returns where it ends."""
        for k, d in notes:
            if k:
                self.note(ch, beat, d, k, vel)
            beat += d
        return beat

    def roll(self, ch: int, beat: float, dur: float, note: int | str, v0: int, v1: int, step: float = 1 / 8):
        """A roll: repeated strokes, `v0` to `v1`."""
        k = int(dur / step)
        for i in range(k):
            self.note(ch, beat + i * step, step, note, int(v0 + (v1 - v0) * i / max(1, k - 1)))

    def write(self, path: Path):
        f = mido.MidiFile(type=1, ticks_per_beat=TPB)
        head = mido.MidiTrack()
        head.append(mido.MetaMessage("set_tempo", tempo=mido.bpm2tempo(self.bpm), time=0))
        f.tracks.append(head)
        for ch, ev in sorted(self.events.items()):
            t = mido.MidiTrack()
            if ch != DRUMS:
                t.append(mido.Message("program_change", channel=ch, program=self.programs.get(ch, 0), time=0))
            t.append(mido.Message("control_change", channel=ch, control=7, value=self.volumes.get(ch, 100), time=0))
            t.append(mido.Message("control_change", channel=ch, control=91, value=70, time=0))  # reverb send
            now = 0
            for beat, kind, k, vel in sorted(ev, key=lambda e: (e[0], e[1])):
                tick = round(beat * TPB)
                t.append(mido.Message("note_on" if kind else "note_off", channel=ch, note=k, velocity=vel, time=tick - now))
                now = tick
            f.tracks.append(t)
        f.save(path)


def orchestra(s: Score):
    """The band every anthem here uses: channel → instrument."""
    s.instrument(0, TRUMPET, 110)
    s.instrument(1, HORN, 100)
    s.instrument(2, TROMBONE, 95)
    s.instrument(3, TUBA, 100)
    s.instrument(4, STRINGS, 95)
    s.instrument(5, CONTRABASS, 95)
    s.instrument(6, TIMPANI, 115)
    s.instrument(7, CHOIR, 90)
    s.instrument(8, GLOCKEN, 60)
    s.instrument(10, BRASS, 90)
    s.volumes[DRUMS] = 105


def chords_under(s: Score, beat: float, bars: list[str], harmony: dict[str, tuple[list[str], str]], beats_a_bar=4,
                 tutti=False):
    """Each bar's chord (two halves: "D A" splits the bar) on strings, trombones and tuba, timpani on its root."""
    for bar, names in enumerate(bars):
        halves = names.split()
        for h, name in enumerate(halves):
            notes, root = harmony[name]
            d = beats_a_bar / len(halves)
            b = beat + bar * beats_a_bar + h * d
            s.chord(4, b, d, notes, 72 if not tutti else 88)
            s.chord(2, b, d, notes[:3], 70 if not tutti else 90)
            s.note(3, b, d, root, 92)
            s.note(5, b, d, n(root) + 12, 88)
            s.note(6, b, 1, n(root) + 24, 110 if h == 0 else 90)
            if tutti and d >= 2:
                s.note(6, b + 2, 1, n(root) + 24, 85)


def march(s: Score, beat: float, bars: int, loud=False):
    """The bass drum on 1 and 3, the snare's march figure."""
    for bar in range(bars):
        b = beat + bar * 4
        s.note(DRUMS, b, 1, BASS_DRUM, 110 if loud else 92)
        s.note(DRUMS, b + 2, 1, BASS_DRUM, 100 if loud else 84)
        for x, v in ((1, 70), (2.5, 55), (2.75, 60), (3, 75)):
            s.note(DRUMS, b + x, 0.25, SNARE, v + (15 if loud else 0))


def muanlartins() -> Score:
    """The channel's anthem: the tune climbs (I, ii, V) twice, then the run to the high dó; ~30 s."""
    s = Score(100)
    orchestra(s)
    H = {"C": (["C4", "E4", "G4", "C5"], "C2"), "G": (["B3", "D4", "G4", "D5"], "G1"), "G7": (["B3", "F4", "G4", "D5"], "G1"),
         "Dm": (["D4", "F4", "A4", "D5"], "D2"), "F": (["C4", "F4", "A4", "C5"], "F1"), "Am": (["C4", "E4", "A4", "C5"], "A1"),
         "C/G": (["C4", "E4", "G4", "C5"], "G1")}
    # the roll in, and the stab
    s.roll(6, 0, 3.5, "C3", 30, 115)
    s.roll(DRUMS, 2, 1.75, SNARE, 20, 100, 1 / 12)
    s.note(DRUMS, 4, 2, CRASH, 120)
    s.chord(0, 4, 0.5, ["C5", "E5", "G5"], 120)
    s.chord(10, 4, 0.5, ["C4", "G4", "C5", "E5"], 115)
    s.note(6, 4, 1, "C3", 125)
    # A: horns and strings, the tune once (bars 2–5)
    a = 5.0
    tune_a = [("G4", 1), ("C5", 1), ("E5", 2), ("D5", 1), ("E5", 1), ("F5", 1), ("D5", 1),
              ("E5", 2), ("C5", 1), ("E5", 1), ("G5", 3), (None, 1)]
    s.line(1, a, tune_a, 100)
    s.line(4, a, [(k and n(k) + 12, d) for k, d in tune_a], 70)
    chords_under(s, a, ["C", "G7", "C Am", "G"], H)
    march(s, a, 4)
    # B: the trumpets join, ii and V (bars 6–9)
    b = a + 16
    tune_b = [("A4", 1), ("D5", 1), ("F5", 2), ("E5", 1), ("D5", 1), ("C5", 1), ("B4", 1),
              ("B4", 1), ("D5", 1), ("G5", 2), ("G5", 1), ("F5", 1), ("E5", 1), ("D5", 1)]
    s.line(0, b, tune_b, 105)
    s.line(1, b, tune_b, 95)
    s.line(7, b, [(k and n(k) - 12, d) for k, d in tune_b], 80)
    chords_under(s, b, ["Dm", "G", "G", "G7"], H)
    march(s, b, 4)
    s.note(DRUMS, b + 15, 1, CRASH, 90)
    s.roll(DRUMS, b + 15, 1, SNARE, 50, 110, 1 / 12)
    # C: everyone, the climax (bars 10–13)
    c = b + 16
    tune_c = [("G4", 1), ("C5", 1), ("E5", 2), ("A4", 1), ("D5", 1), ("F5", 2),
              ("E5", 1), ("G5", 1), ("C6", 1), ("B5", 1), ("A5", 2), ("G5", 2)]
    for ch, v, shift in ((0, 120, 0), (1, 110, -12), (7, 100, -12), (10, 100, -12), (8, 70, 12)):
        s.line(ch, c, [(k and (n(k) + shift), d) for k, d in tune_c], v)
    chords_under(s, c, ["C", "F", "C/G", "F G"], H, tutti=True)
    march(s, c, 4, loud=True)
    s.note(DRUMS, c, 2, CRASH, 115)
    s.note(DRUMS, c + 8, 2, CRASH2, 110)
    # the run (sol-dó-mi-sol) and the high dó held, the stab, the roll under it
    e = c + 16
    run = [("G4", 0.5), ("C5", 0.5), ("E5", 0.5), ("G5", 0.5), ("C6", 6)]
    for ch, v, shift in ((0, 125, 0), (1, 110, -12), (7, 105, -12), (10, 105, -12), (8, 75, 12)):
        s.line(ch, e, [(n(k) + shift, d) for k, d in run], v)
    s.chord(4, e + 2, 6, ["C4", "E4", "G4", "C5", "E5"], 95)
    s.chord(2, e + 2, 6, ["C3", "G3", "E4"], 100)
    s.note(3, e + 2, 6, "C2", 100)
    s.note(5, e + 2, 6, "C3", 95)
    s.note(DRUMS, e + 2, 4, CRASH, 125)
    s.note(DRUMS, e + 2, 4, CRASH2, 110)
    s.note(DRUMS, e + 2, 1, BASS_DRUM, 125)
    s.roll(6, e + 2.5, 5, "C3", 70, 120)
    s.note(6, e + 7.5, 1, "C3", 127)
    s.note(DRUMS, e + 7.5, 2, BASS_DRUM, 127)
    s.note(DRUMS, e + 7.5, 3, CRASH, 127)
    s.chord(0, e + 7.5, 1, ["C5", "E5", "G5", "C6"], 127)
    s.chord(10, e + 7.5, 1, ["C3", "G3", "C4", "E4"], 127)
    return s


def alegria() -> Score:
    """Beethoven's Ode to Joy as a stadium march, in D: the tune twice (the second time everyone), the bridge, the
    tune again; ~40 s."""
    s = Score(116)
    orchestra(s)
    H = {"D": (["D4", "F#4", "A4", "D5"], "D2"), "A": (["C#4", "E4", "A4", "C#5"], "A1"), "G": (["D4", "G4", "B4", "D5"], "G1"),
         "A7": (["C#4", "G4", "A4", "E5"], "A1")}
    s.roll(6, 0, 3.5, "D3", 30, 115)
    s.roll(DRUMS, 2, 1.75, SNARE, 20, 100, 1 / 12)
    phrase1 = [("F#5", 1), ("F#5", 1), ("G5", 1), ("A5", 1), ("A5", 1), ("G5", 1), ("F#5", 1), ("E5", 1),
               ("D5", 1), ("D5", 1), ("E5", 1), ("F#5", 1), ("F#5", 1.5), ("E5", 0.5), ("E5", 2)]
    phrase2 = phrase1[:12] + [("E5", 1.5), ("D5", 0.5), ("D5", 2)]
    bridge = [("E5", 1), ("E5", 1), ("F#5", 1), ("D5", 1), ("E5", 1), ("F#5", 0.5), ("G5", 0.5), ("F#5", 1), ("D5", 1),
              ("E5", 1), ("F#5", 0.5), ("G5", 0.5), ("F#5", 1), ("E5", 1), ("D5", 1), ("E5", 1), ("A4", 2)]
    h1, h2, hb = ["D", "D A", "D", "A"], ["D", "D A", "D", "A D"], ["A", "A D", "A D", "D A"]
    t = 4.0
    # first time: horns and strings
    s.note(DRUMS, t, 2, CRASH, 110)
    for p, h in ((phrase1, h1), (phrase2, h2)):
        s.line(1, t, [(k and n(k) - 12, d) for k, d in p], 100)
        s.line(4, t, p, 72)
        chords_under(s, t, h, H)
        march(s, t, 4)
        t += 16
    # the bridge: the trumpets, the choir
    s.line(0, t, bridge, 105)
    s.line(7, t, [(n(k) - 12, d) for k, d in bridge], 85)
    chords_under(s, t, hb, H)
    march(s, t, 4)
    s.roll(DRUMS, t + 14, 2, SNARE, 50, 115, 1 / 12)
    t += 16
    # everyone
    s.note(DRUMS, t, 2, CRASH, 120)
    for ch, v, shift in ((0, 120, 0), (1, 110, -12), (7, 100, -12), (10, 100, -12), (8, 65, 12)):
        s.line(ch, t, [(k and n(k) + shift, d) for k, d in phrase2], v)
    chords_under(s, t, h2[:3] + ["A"], H, tutti=True)
    march(s, t, 4, loud=True)
    t += 12
    # the last bar broadened: E. D | D held, the stab
    s.chord(4, t + 4, 5, ["D4", "F#4", "A4", "D5", "F#5"], 95)
    s.chord(2, t + 4, 5, ["D3", "A3", "F#4"], 100)
    s.note(3, t + 4, 5, "D2", 100)
    s.note(5, t + 4, 5, "D3", 95)
    for ch, v in ((0, 125), (1, 110), (10, 110)):
        s.note(ch, t + 4, 5, "D5" if ch else "D6", v)
    s.note(DRUMS, t + 4, 4, CRASH, 125)
    s.note(DRUMS, t + 4, 1, BASS_DRUM, 125)
    s.roll(6, t + 4.5, 4, "D3", 70, 120)
    s.note(6, t + 8.5, 1, "D3", 127)
    s.note(DRUMS, t + 8.5, 3, CRASH, 127)
    s.note(DRUMS, t + 8.5, 2, BASS_DRUM, 127)
    s.chord(0, t + 8.5, 1, ["D5", "F#5", "A5", "D6"], 127)
    s.chord(10, t + 8.5, 1, ["D3", "A3", "D4", "F#4"], 127)
    return s


def parabens() -> Score:
    """The birthday tune in C, 3/4 at 120: a bar of roll, then brass, choir and bells over an oom-pah-pah, the last
    line held back a little and a stab."""
    s = Score(120)
    orchestra(s)
    s.volumes[7] = 118
    s.volumes[0] = 88
    H = {"C": (["E4", "G4", "C5"], "C2"), "G": (["D4", "G4", "B4"], "G1"), "F": (["F4", "A4", "C5"], "F1")}
    s.roll(DRUMS, 0, 2.75, SNARE, 25, 105, 1 / 12)
    s.roll(6, 0, 2.75, "G2", 40, 110)
    s.chord(10, 0, 0.4, ["G3", "B3", "D4", "F4"], 95)
    tune = [("G4", .75), ("G4", .25), ("A4", 1), ("G4", 1), ("C5", 1), ("B4", 2), ("G4", .75), ("G4", .25), ("A4", 1), ("G4", 1), ("D5", 1), ("C5", 2),
            ("G4", .75), ("G4", .25), ("G5", 1), ("E5", 1), ("C5", 1), ("B4", 1), ("A4", 2), ("F5", .75), ("F5", .25), ("E5", 1), ("C5", 1), ("D5", 1), ("C5", 4)]
    for ch, v, shift in ((0, 92, 0), (1, 88, -12), (7, 118, 0), (4, 80, 0), (8, 85, 12)):
        s.line(ch, 3, [(n(k) + shift, d) for k, d in tune], v)
    s.line(11, 3, [(n(k) - 12, d) for k, d in tune], 112)
    s.instrument(11, 53, 105)  # "oohs" an octave under: the men
    s.line(12, 3, [(k, d) for k, d in tune], 95)
    s.instrument(12, 21, 70)  # an accordion doubling it
    for bar, name in enumerate(["C", "G", "G", "C", "C", "F", "C G", "C"]):
        b = 4 + bar * 3
        partes = name.split()
        notes, root = H[partes[0]]
        s.note(3, b, 1, root, 105)
        s.note(5, b, 1, n(root) + 12, 95)
        s.note(DRUMS, b, 1, BASS_DRUM, 105)
        for k in (1, 2):
            nn = H[partes[-1]][0] if k == 2 else notes
            s.chord(2, b + k, 0.5, [n(x) - 12 for x in nn], 80)
            s.chord(12, b + k, 0.5, nn, 60)
            for q in range(3):
                s.note(DRUMS, b + k + q * 0.02, 0.3, 39, 82 + q * 8)  # the room's hands
            s.note(DRUMS, b + k, 0.3, 54, 60)
    e = 28
    s.note(DRUMS, 25, 3, CRASH, 110)
    s.roll(DRUMS, 25.5, 2.4, SNARE, 40, 115, 1 / 12)
    s.chord(4, 25, 3, ["C4", "E4", "G4", "C5"], 90)
    s.chord(10, e, 0.7, ["C3", "G3", "C4", "E4", "G4"], 122)
    s.chord(0, e, 0.7, ["C5", "E5", "G5", "C6"], 118)
    s.note(3, e, 0.7, "C2", 120)
    s.note(DRUMS, e, 2, CRASH, 122)
    s.note(DRUMS, e, 1, BASS_DRUM, 125)
    return s


def aleluia(tmp: Path) -> Path:
    """Mutopia's Hallelujah, re-voiced (choir for the voices, a string section, horns doubling the tenors and basses)
    at 100 bpm, its first 16 bars (the orchestra's three, then the choir's Hallelujahs, "For the Lord God
    omnipotent reigneth" and the Hallelujahs again) to bar 17's D held."""
    z = tmp / "hallelujah.zip"
    urllib.request.urlretrieve(HALLELUJAH, z)
    with zipfile.ZipFile(z) as zz:
        zz.extract("combined-score.mid", tmp)
    src = mido.MidiFile(tmp / "combined-score.mid")
    programs = {"Oboes": 68, "Bassoon": 70, "Trumpets": TRUMPET, "Timpani": TIMPANI, "ViolinI": STRINGS,
                "ViolinII": STRINGS, "Viola": STRINGS, "Cello": STRINGS, ":Sop": CHOIR, ":Alto": CHOIR, ":Tenor": CHOIR,
                ":Bass": CHOIR}
    stop = 16 * 4 * src.ticks_per_beat
    out = mido.MidiFile(type=1, ticks_per_beat=src.ticks_per_beat)
    head = mido.MidiTrack([mido.MetaMessage("set_tempo", tempo=mido.bpm2tempo(100), time=0)])
    out.tracks.append(head)
    doubles = []
    for track in src.tracks[1:]:
        name = next((p for p in programs if track.name.strip().startswith(p)), None)
        if not name:
            continue
        t = mido.MidiTrack()
        now = 0
        held = set()
        for msg in track:
            now += msg.time
            if msg.is_meta or msg.type in ("program_change", "control_change"):
                continue
            if now > stop:
                break
            if msg.type == "note_on" and msg.velocity:
                held.add((msg.channel, msg.note))
            elif msg.type in ("note_off", "note_on"):
                held.discard((msg.channel, msg.note))
            t.append(msg.copy(time=now))
        if not t:
            continue
        ch = t[0].channel
        lead = [mido.Message("program_change", channel=ch, program=programs[name], time=0),
                mido.Message("control_change", channel=ch, control=91, value=80, time=0),
                mido.Message("control_change", channel=ch, control=7, value=110 if name.startswith(":") else 95, time=0)]
        # the last chord held two more beats, then let go
        end = stop + 3 * src.ticks_per_beat
        tail = [mido.Message("note_off", channel=c, note=k, velocity=0, time=end) for c, k in held]
        events = lead + list(t) + tail
        if name in (":Tenor", ":Bass"):
            doubles.append((t, 14 if name == ":Tenor" else 15))
        out.tracks.append(absolute_to_delta(events))
    # horns on the tenors, trombones on the basses
    for t, ch in doubles:
        prog = HORN if ch == 14 else TROMBONE
        events = [mido.Message("program_change", channel=ch, program=prog, time=0),
                  mido.Message("control_change", channel=ch, control=7, value=80, time=0),
                  mido.Message("control_change", channel=ch, control=91, value=80, time=0)]
        events += [m.copy(channel=ch) for m in t]
        out.tracks.append(absolute_to_delta(events))
    path = tmp / "aleluia.mid"
    out.save(path)
    return path


def absolute_to_delta(events) -> mido.MidiTrack:
    t = mido.MidiTrack()
    now = 0
    for m in sorted(events, key=lambda m: m.time):
        t.append(m.copy(time=m.time - now))
        now = m.time
    return t


def render(mid: Path, name: str, tmp: Path):
    wav = tmp / f"{name}.wav"
    subprocess.run([str(FLUIDSYNTH), "-ni", "-q", "-g", "0.5", "-r", "48000", "-R", "1", "-C", "1",
                    "-o", "synth.reverb.room-size=0.75", "-o", "synth.reverb.level=0.6",
                    "-F", to_windows(wav), to_windows(SOUNDFONT), to_windows(mid)], check=True, cwd="/mnt/c")
    OUT.mkdir(parents=True, exist_ok=True)
    out = OUT / f"hino-{name}.mp3" if name != "parabens" else SITE / "public/stream/festa/sons/tradicional.mp3"
    out.parent.mkdir(parents=True, exist_ok=True)
    # trim the silence after, fade the tail, -16 LUFS like the stream's sounds, then a limiter
    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(wav)],
                               capture_output=True, text=True, check=True).stdout)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(wav), "-af",
                    f"silenceremove=stop_periods=-1:stop_duration=1:stop_threshold=-60dB,afade=t=out:st={dur - 1.5:.2f}:d=1.5,"
                    "loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000",
                    "-c:a", "libmp3lame", "-b:a", "192k", str(out)], check=True)
    print(out.relative_to(SITE))


def main():
    if not FLUIDSYNTH or not SOUNDFONT.exists():
        sys.exit(f"FluidSynth or the soundfont is missing in {FLUID} (see this file's docstring)")
    names = sys.argv[1:] or ["muanlartins", "alegria", "aleluia", "parabens"]
    win_tmp = PROGRAMS.parent / "Temp"  # Windows' own temp, so fluidsynth.exe reads and writes it
    with tempfile.TemporaryDirectory(dir=win_tmp) as d:
        tmp = Path(d)
        for name in names:
            if name == "aleluia":
                mid = aleluia(tmp)
            else:
                mid = tmp / f"{name}.mid"
                {"muanlartins": muanlartins, "alegria": alegria, "parabens": parabens}[name]().write(mid)
            render(mid, name, tmp)


if __name__ == "__main__":
    main()
