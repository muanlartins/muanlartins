# Carros como chapéus do criador

As peças `carro-octane` e `carro-fennec` usam o slot `chapeu` e o ponto `topo` do manequim K1. O ajuste `aperta` acomoda o cabelo sob a touca. T1 pinta a lataria e a faixa, T2 pinta a base, os vidros e os pneus e T3 pinta os detalhes. Nenhuma forma livre é necessária.

`mini.py` usa o [Octane](https://sketchfab.com/3d-models/octane-rocket-league-car-9910f0a5d158425bbc7deb60c7a81f69) e o [Fennec](https://sketchfab.com/3d-models/fennec-rocket-league-car-5b43b50b6eeb4a12a29671df3418f57a) de Jako ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)) em `public/models` e prepara `carros.json` ao lado do kit. O Blender simplifica os painéis, substitui rodas e aros e acrescenta a touca. Preserve a atribuição ao distribuir as peças derivadas.

## Reproduzir em uma cópia local

No Bash, a partir da raiz do projeto, com o molde e o kit já gerados, execute fora da live.

```bash
criador="$HOME/.local/share/muanlartins/criador"
python="$criador/.venv/bin/python"
d=$(mktemp -d)
cp -a "$criador"/{kit,molde} "$d/"
kit="$d/kit"
s=scripts/criador
g="$s/garagem"
"$python" "$g/mini.py" "$kit"
blender -b --python-exit-code 1 --python "$s/adereco.py" -- "$kit" carro-{octane,fennec}
"$python" "$s/receitas.py" "$kit" "$g"/receitas/{octane,fennec}.json -o "$d/Angulos.png"
"$python" "$s/prova.py" "$kit" carro-{octane,fennec}
"$python" "$s/miniaturas.py" "$kit" chapeu-carro-{octane,fennec}
"$python" "$g/conferir.py" "$kit"
echo "$d"
```

`conferir.py` monta o catálogo e verifica as ações do manequim. Para cada chapéu, verifica a posição e a orientação em relação à cabeça em cinco instantes de cada ação, testa as três cores separadamente e tira a peça. Revise também as pranchas de encaixe e os movimentos com as mãos acima da cabeça.
