# Where every island stands in the world, its shape, and the bridges between them (mundo/ilhas.md). Metres, the page's
# axes: x east, z south, the square's middle at the origin. servidor/lugares.js has the same numbers for the page.
import math
TAU = math.tau

def borda_da_praca(a): return 25.0 * (1 + 0.045 * math.sin(a * 3 + 1) + 0.035 * math.sin(a * 5 + 2.2) + 0.02 * math.sin(a * 9))
# the ways out of the square: degrees round it (0: south), the sign on each one's arch and its colour
SAIDAS = ((0, "FESTA", "rosa"), (138, "CINEMA", "coral"), (219, "FLIPERAMA", "lilas"))
def relevo_da_praca(x, z):
    """Flat in the middle, gentle knolls outside, level on the ways out and where the train stops, rounded down at the edge."""
    r, a = math.hypot(x, z), math.atan2(x, z)
    fora = max(0.0, min(1.0, (r - 13.5) / 5))
    h = fora * (0.55 + 0.45 * math.sin(a * 4 + 0.7)) * 0.9
    h *= max(0.0, min(1.0, (math.hypot((x + 21) / 6, (z - 1) / 10) - 0.8) / 0.6))
    h *= max(0.0, min(1.0, (math.hypot(x + 8.35, z + 16.4) - 2.0) / 2.2)) # the ring of wind's
    for g, *_ in SAIDAS:
        k = math.radians(g)
        if x * math.sin(k) + z * math.cos(k) > 0: h *= max(0.0, min(1.0, (abs(x * math.cos(k) - z * math.sin(k)) - 1.8) / 2.6))
    q = r / borda_da_praca(a)
    return h - max(0.0, q - 0.93) ** 2 * 130

# each place's island: its middle, half its width and depth, and where the room's own origin is from that middle
ILHAS = dict(
    cinema=dict(x=36.0, z=-39.5, rx=14.5, rz=14.5, sala=(0.0, -2.5), porta=(0.0, 7.6)),
    fliperama=dict(x=-33.0, z=-41.0, rx=13.5, rz=13.5, sala=(0.0, -2.0), porta=(0.0, 5.8)),
    oficina=dict(x=73.0, z=-37.0, rx=13.5, rz=13.5, sala=(0.0, -2.0), porta=(0.0, 5.8)),
    ginasio=dict(x=-76.0, z=-38.0, rx=22.5, rz=22.5, sala=(0.0, 0.0), porta=(13.6, -13.6)),
    # to the west, between the gym and the party, and past the party to the south-east (each a room behind its door but the stadium)
    estadio=dict(x=-81.0, z=7.0, rx=18.5, rz=16.5, sala=(0.0, 0.0), porta=(0.0, 9.6)),
    tribunal=dict(x=-46.0, z=23.0, rx=14.5, rz=14.5, sala=(0.0, -2.5), porta=(0.0, 6.6)),
    escola=dict(x=-82.0, z=47.5, rx=14.5, rz=14.5, sala=(0.0, -2.5), porta=(0.0, 6.0)),
    teatro=dict(x=-51.5, z=63.5, rx=15.5, rz=15.5, sala=(0.0, -3.0), porta=(0.0, 7.0)),
    estudio=dict(x=54.5, z=76.0, rx=13.5, rz=13.5, sala=(0.0, -2.0), porta=(0.0, 5.8)),
    analise=dict(x=88.5, z=83.0, rx=14.0, rz=14.0, sala=(0.0, -2.2), porta=(0.0, 6.0)),
    consultorio=dict(x=59.5, z=108.5, rx=12.5, rz=12.5, sala=(0.0, -1.8), porta=(0.0, 5.4)),
    festa=dict(x=0.5, z=67.0, rx=32.0, rz=31.0, sala=(-15.5, -19.0), porta=(-0.5, -22.0)),
)
def borda_de(id):
    i = ILHAS[id]; n = 2.15 if id != "festa" else 3.2; f = sum(map(ord, id)) % 7
    def borda(a):
        s, c = abs(math.sin(a)) / i["rx"], abs(math.cos(a)) / i["rz"]
        return (s ** n + c ** n) ** (-1 / n) * (1 + 0.028 * math.sin(a * 3 + f) + 0.022 * math.sin(a * 5 + f * 2) + 0.012 * math.sin(a * 9 + f))
    return borda
def _na_praca(g, r=23.6): k = math.radians(g); return (math.sin(k) * r, math.cos(k) * r)
# each bridge: from where (in the world), to where, whose island builds it
PONTES = dict(
    festa=(_na_praca(0), (0.2, 38.0)),
    cinema=(_na_praca(138), (26.6, -29.7)),
    fliperama=(_na_praca(219), (-24.9, -30.9)),
    oficina=((48.9, -36.2), (61.3, -35.6)),
    ginasio=((-45.0, -44.4), (-58.6, -48.9)),
)
def _entre(a, b, ga, gb, fa=0.93, fb=0.93):
    """From one island's edge to another's: degrees round each (0: south)."""
    r = []
    for id, g, f in ((a, ga, fa), (b, gb, fb)): k = math.radians(g); i = ILHAS[id]; d = borda_de(id)(k) * f; r.append((round(i["x"] + math.sin(k) * d, 2), round(i["z"] + math.cos(k) * d, 2)))
    return tuple(r)
# an island's first bridge is the one it's reached by; the others it builds have a name of their own, `<island>_<where>`
PONTES.update(
    estadio=_entre("ginasio", "estadio", -8, 178), escola=_entre("estadio", "escola", -8, 176), tribunal=_entre("estadio", "tribunal", 62, -98),
    teatro=_entre("tribunal", "teatro", 14, 176), teatro_escola=_entre("escola", "teatro", 66, -106), teatro_festa=_entre("festa", "teatro", -93, 86),
    estudio=_entre("festa", "estudio", 82, -88), analise=_entre("estudio", "analise", 78, -100), consultorio=_entre("estudio", "consultorio", 8, 180),
)
# the bridges that leave each island for somebody else's
def saem_de(id): return [p[0] for k, p in PONTES.items() if DE_ONDE.get(k) == id]
DE_ONDE = dict(oficina="cinema", ginasio="fliperama", estadio="ginasio", escola="estadio", tribunal="estadio", teatro="tribunal", teatro_escola="escola", teatro_festa="festa", estudio="festa", analise="estudio", consultorio="estudio")
