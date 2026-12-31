"""The bomb's dictionary: which words count and which syllables are asked (infra/sala/palavras.txt.gz, silabas.json).

    python3 -I scripts/jogos/palavras.py <folder with fserb/pt-br's files: lexico, icf, conjuga (conjugações), negativas>

From github.com/fserb/pt-br (MIT, Fernando Serboncini). Words go in without accents, sorted, one per line: a word typed
without its accents counts. The lexicon has no plurals, so each word's
regular plurals go in too, and the everyday ones' diminutives. A syllable is asked only when many everyday words have it (`n`), and is written as they mostly are.
"""
import collections, gzip, json, pathlib, re, sys, unicodedata

DE = pathlib.Path(sys.argv[1])
PARA = pathlib.Path(__file__).resolve().parents[2] / "infra" / "sala"
ler = lambda n: [l.strip() for l in (DE / n).read_text(encoding="utf-8").splitlines() if l.strip()]
nua = lambda p: "".join(c for c in unicodedata.normalize("NFD", p) if not unicodedata.combining(c))
boa = lambda p: re.fullmatch(r"[a-z]{3,24}", p)

lexico = {p.lower() for p in ler("lexico") + ler("conjuga")}
nuas = {nua(p) for p in lexico}
freq = {}
for l in ler("icf"):
    p, _, v = l.rpartition(",")
    if p:
        freq[p.lower()] = float(v)
def plurais(n):
    """Every regular plural a word may take: the lexicon has none, and one too many does no harm."""
    if n.endswith("ao"):
        return [n[:-2] + f for f in ("oes", "aos", "aes")]
    if n.endswith("il"):
        return [n[:-1] + "s", n[:-2] + "eis"]
    if n[-1] == "l":
        return [n[:-1] + "is"]
    if n[-1] == "m":
        return [n[:-1] + "ns"]
    if n[-1] in "rz" or n.endswith("es"):
        return [n + "es"]
    return [n + "s"] if n[-1] in "aeioun" else []


def diminutivos(n):
    if n[-1] not in "ao" or n.endswith("ao") or len(n) < 4:
        return [n + f for f in ("zinho", "zinha", "zinhos", "zinhas")]
    r = n[:-1]
    r = r[:-1] + "qu" if r[-1] == "c" else r + "u" if r[-1] == "g" else r
    return [r + f for f in ("inho", "inha", "inhos", "inhas")]


derivadas = {x for p in ler("lexico") for x in plurais(nua(p.lower()))} | {x for p in lexico & freq.keys() if freq[p] < 14 for x in diminutivos(nua(p))}
lexico |= {p for p in freq if nua(p) in derivadas}
FORA = {nua(p.lower()) for p in ler("negativas")}
MAIS_FORA = re.compile(r"viad(o|a|inh)|puta|puteir|piroc|bucet|bocet|xoxot|estupr|nazi|crioul|macac(o|a)s?$|retardad|mongol|negro|negra|preto|preta|judeu|judia|cigan|aleijad|caralh|foder|fodid|cacete|punhet|porra|merda|bosta|cuzao|cuzinh|vagabund|penis|vagina|sexo|sexual|suicid|pedofil")
# these stay words that count; what goes is what nobody should be handed as an example
ruim = lambda n: n in FORA or MAIS_FORA.search(n)
palavras = sorted({n for n in {nua(p) for p in lexico} | derivadas if boa(n) and n not in FORA})
(PARA / "palavras.txt.gz").write_bytes(gzip.compress(("\n".join(palavras) + "\n").encode(), 9, mtime=0))

# the everyday words, each once in its most used spelling
comuns = {}
for p in sorted(lexico & freq.keys(), key=freq.get):
    n = nua(p)
    if freq[p] <= 14.6 and boa(n) and 4 <= len(n) <= 11 and not ruim(n):
        comuns.setdefault(n, p)
conta = collections.Counter()
grafia = collections.defaultdict(collections.Counter)
exemplos = collections.defaultdict(list)
for n, p in comuns.items():
    if len(p) != len(n):
        continue
    for k in (2, 3):
        vistos = set()
        for i in range(len(n) - k + 1):
            s = n[i : i + k]
            if s in vistos:
                continue
            vistos.add(s)
            conta[s] += 1
            grafia[s][p[i : i + k]] += 1
            if len(exemplos[s]) < 12 and 5 <= len(n) <= 9:
                exemplos[s].append(p)
VOGAL = "aeiou"
def silaba(s):
    """Reads as a syllable: one run of vowels, not opening with a pair nobody could say."""
    if not re.fullmatch(r"(?:[bcdfgptv][lr]|[cln]h|qu|gu|[bcdfgjlmnprstvxz])?[aeiou]{1,2}[lmnrsz]?", s):
        return False
    return not re.fullmatch(r"[aeiou]{2,3}", s) and not s.endswith("q")
lista = []
for s, n in conta.most_common():
    if n >= 45 and silaba(s) and len(exemplos[s]) >= 6:
        g, vezes = grafia[s].most_common(1)[0]
        lista.append([s, g if vezes > 0.6 * n else s, n, exemplos[s]])
(PARA / "silabas.json").write_text(json.dumps(lista, ensure_ascii=False, separators=(",", ":")).replace("],[\"", "],\n[\"") + "\n", encoding="utf-8")
print(len(palavras), "palavras", (PARA / "palavras.txt.gz").stat().st_size // 1024, "KB;", len(comuns), "comuns;", len(lista), "sílabas")
for a, b in ((400, 1e9), (180, 400), (45, 180)):
    q = [x for x in lista if a <= x[2] < b]
    print(a, len(q), " ".join(f"{x[1]}" for x in q[:: max(1, len(q) // 40)]))
S = set(palavras)
faltam = [w for w in "casas arraial fogueira cancoes corações jogadores celulares abacaxis bandeirinhas paozinho fogueirinha pasteis barris foguetes lapis onibus video pizza quentao pamonha".split() if nua(w) not in S]
print("faltam:", faltam)
