# The string of birthday photographs (festa/varal.js), baked by itself: it stays in the house all year, and the
# birthday's own set (lembrancas.py) only loads for one.
import json, random
from base import caixa, mat, em
from aniversario import peca
import lembrancas as le

MARGEM = 0.002

def construir():
    random.seed(5)
    em("estrutura")
    caixa("descarte", 0.01, 0.01, 0.01, (0, 0, -5), mat("descarte", "#ffffff", "liso"))
    em("moveis")
    caixa("descarte2", 0.01, 0.01, 0.01, (0, 0, -5.1), mat("descarte", "#ffffff", "liso"))
    dados = {}
    peca("varal", lambda: dados.update(lista=le.varal()))
    import bpy
    bpy.data.objects["m_varal"]["lista"] = json.dumps(dados["lista"])
    em("so_assar")
    caixa("chao_fora", 60, 60, 0.02, (0, 0, -0.03), mat("piso_festa", "#4a5170", "liso"))

luzes = le.luzes
