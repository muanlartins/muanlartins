// The pieces the three screens share: the items' icons, the colours and text with an outline.

using System.Collections.Generic;
using Microsoft.Xna.Framework;
using Monocle;

namespace Celeste.Mod.MuanlartinsGuia {
    public static class Desenho {
        public static readonly Color Fundo = Calc.HexToColor("12101f");
        public static readonly Color Apagado = Calc.HexToColor("a9a3c4");

        public static Color Cor(Tipo tipo) => tipo switch {
            Tipo.Coracao => Calc.HexToColor("6fc7ff"),
            Tipo.Fita => Calc.HexToColor("ff8ad8"),
            Tipo.Gema => Calc.HexToColor("ffd75e"),
            _ => Calc.HexToColor("ff5d6c")
        };

        private static readonly Dictionary<Tipo, MTexture> icones = new Dictionary<Tipo, MTexture>();

        private static MTexture Achar(Tipo tipo) {
            if (icones.TryGetValue(tipo, out MTexture t)) return t;
            string[] nomes = tipo switch {
                Tipo.Coracao => new[] { "collectables/heartgem/0/spin00" },
                Tipo.Fita => new[] { "collectables/cassette" },
                Tipo.Morango => new[] { "collectables/strawberry" },
                _ => new string[0]
            };
            foreach (string n in nomes)
                if (t == null && GFX.Gui.Has(n)) t = GFX.Gui[n];
            if (t == null && tipo == Tipo.Fita && MTN.Journal != null && MTN.Journal.Has("cassette")) t = MTN.Journal["cassette"];
            return icones[tipo] = t;
        }

        /// <summary>An item's picture, `lado` pixels at its longest; a diamond of its colour when the game has none.</summary>
        public static void Icone(Tipo tipo, Vector2 onde, float lado, float alfa = 1f) {
            MTexture t = Achar(tipo);
            if (t != null) {
                t.DrawCentered(onde, Color.White * alfa, lado / System.Math.Max(t.Width, t.Height));
                return;
            }
            Losango(onde, lado * 0.42f + 3f, Color.Black * alfa);
            Losango(onde, lado * 0.42f, Cor(tipo) * alfa);
        }

        public static void Losango(Vector2 c, float r, Color cor) {
            for (float y = -r; y < r; y++) {
                float l = r - System.Math.Abs(y);
                Draw.Rect(c.X - l, c.Y + y, l * 2, 1.5f, cor);
            }
        }

        /// <summary>A solid arrowhead with its tip at `ponta`.</summary>
        public static void Seta(Vector2 ponta, Vector2 direcao, float tamanho, Color cor) {
            Vector2 lado = new Vector2(-direcao.Y, direcao.X);
            for (float k = 0; k < tamanho; k += 1f) {
                float l = k * 0.62f;
                Vector2 c = ponta - direcao * k;
                Draw.Line(c - lado * l, c + lado * l, cor, 2f);
            }
        }

        public static void Texto(string s, Vector2 onde, float escala, Color cor, float ancora = 0f) {
            ActiveFont.DrawOutline(s, onde, new Vector2(ancora, 0.5f), Vector2.One * escala, cor, 2f, Color.Black * (cor.A / 255f));
        }

        public static List<string> Quebrar(string s, float largura, float escala) {
            var linhas = new List<string>();
            string linha = "";
            foreach (string palavra in s.Split(' ')) {
                string tentar = linha == "" ? palavra : linha + " " + palavra;
                if (linha != "" && ActiveFont.Measure(tentar).X * escala > largura) {
                    linhas.Add(linha);
                    linha = palavra;
                } else linha = tentar;
            }
            if (linha != "") linhas.Add(linha);
            return linhas;
        }
    }
}
