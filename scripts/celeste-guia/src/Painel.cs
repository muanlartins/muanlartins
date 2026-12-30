// The chapter's card, while the checkpoint is being picked: what the save still misses from the one on top. The card
// itself already stamps the strawberries and the tape; the heart and the gems it never says.

using System;
using System.Collections.Generic;
using System.Linq;
using System.Reflection;
using Microsoft.Xna.Framework;
using Monocle;

namespace Celeste.Mod.MuanlartinsGuia {
    public static class Painel {
        private const BindingFlags TUDO = BindingFlags.Instance | BindingFlags.Public | BindingFlags.NonPublic;
        private static readonly FieldInfo campoModo = typeof(OuiChapterPanel).GetField("selectingMode", TUDO);
        private static readonly FieldInfo campoIniciado = typeof(OuiChapterPanel).GetField("initialized", TUDO);
        private static readonly PropertyInfo opcoes = typeof(OuiChapterPanel).GetProperty("options", TUDO);
        private static readonly PropertyInfo opcao = typeof(OuiChapterPanel).GetProperty("option", TUDO);
        private static readonly PropertyInfo onde = typeof(OuiChapterPanel).GetProperty("OptionsRenderPosition", TUDO);
        private static FieldInfo campoSala;
        private static AreaKey lida;
        private static List<Item> itens;

        public static void Ligar() {
            On.Celeste.OuiChapterPanel.Render += AoDesenhar;
            On.Celeste.OuiChapterPanel.Enter += AoEntrar;
        }

        public static void Desligar() {
            On.Celeste.OuiChapterPanel.Render -= AoDesenhar;
            On.Celeste.OuiChapterPanel.Enter -= AoEntrar;
        }

        private static System.Collections.IEnumerator AoEntrar(On.Celeste.OuiChapterPanel.orig_Enter orig, OuiChapterPanel self, Oui de) {
            itens = null;
            return orig(self, de);
        }

        private static void AoDesenhar(On.Celeste.OuiChapterPanel.orig_Render orig, OuiChapterPanel self) {
            orig(self);
            MuanlartinsGuiaModule.Seguro("cartao", () => {
                if (!(bool) campoIniciado.GetValue(self) || (bool) campoModo.GetValue(self) || self.Area.Mode != AreaMode.Normal) return;
                if (itens == null || lida != self.Area) {
                    lida = self.Area;
                    itens = Itens.Faltando(self.Area, true);
                }
                if (itens.Count == 0) return;
                var lista = (System.Collections.IList) opcoes.GetValue(self);
                object atual = lista[(int) opcao.GetValue(self)];
                campoSala ??= atual.GetType().GetField("CheckpointLevelName", TUDO);
                string sala = (string) campoSala.GetValue(atual);
                if (sala != null && sala.Contains('|')) sala = sala.Substring(sala.IndexOf('|') + 1);
                int secao = Itens.SecaoDaSala(self.Area, sala);
                string resumo = Itens.Resumo(itens.Where(i => i.Secao == secao));
                string texto = resumo == "" ? "Daqui não falta nada" : "Falta daqui: " + resumo;
                Vector2 p = (Vector2) onde.GetValue(self) + new Vector2(0f, -186f); // between the photo and the checkpoint's name
                float escala = Math.Min(0.5f, 760f / ActiveFont.Measure(texto).X);
                ActiveFont.Draw(texto, p, Vector2.One * 0.5f, Vector2.One * escala, Color.Black * (resumo == "" ? 0.4f : 0.7f));
            });
        }
    }
}
