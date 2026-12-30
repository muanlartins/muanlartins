// The map of what's missing: the chapter's rooms with her, the items and the way to the one picked; on the right the
// list, with each one's trick and the checkpoint to start from. Opens with M or from the pause menu, with the game
// paused as in its own menus.

using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.Xna.Framework;
using Monocle;

namespace Celeste.Mod.MuanlartinsGuia {
    public sealed class Mapa : Entity {
        private const float LARGURA = 1250f, ALTURA = 1080f, LISTA = 1300f, FIM = 1870f;
        private const int LINHAS = 9;

        private readonly Level level;
        private readonly Bussola bussola;
        private readonly List<Item> itens;
        private int indice;
        private float zoom = 0f, abre;
        private Vector2 centro;
        private Task<Campo> tarefa;
        private Campo campo;
        private string campoDe;
        private bool fechando;

        public Mapa(Level level) {
            this.level = level;
            Tag = Tags.HUD | Tags.PauseUpdate;
            Depth = -10000;
            bussola = level.Entities.FindFirst<Bussola>();
            itens = bussola?.Itens.ToList() ?? new List<Item>();
            string alvo = Bussola.Escolhido ?? bussola?.Alvo?.Chave;
            indice = Math.Max(0, itens.FindIndex(i => i.Chave == alvo));
            level.Paused = true;
            level.PauseLock = true;
            Audio.Play("event:/ui/game/pause");
        }

        private Item Atual => indice < itens.Count ? itens[indice] : null;

        public override void Update() {
            base.Update();
            MuanlartinsGuiaModule.Seguro("mapa", () => {
                abre = Calc.Approach(abre, 1f, Engine.RawDeltaTime * 6f);
                if (fechando) {
                    Fechar();
                    return;
                }
                if (abre >= 1f && (Input.MenuCancel.Pressed || Input.Pause.Pressed || Input.ESC.Pressed || MuanlartinsGuiaModule.Ajustes.Mapa.Pressed)) {
                    Audio.Play("event:/ui/game/unpause");
                    fechando = true; // one frame later, so the same press does nothing in the level
                    return;
                }
                if (itens.Count > 0) {
                    int antes = indice;
                    if (Input.MenuDown.Pressed) indice = (indice + 1) % itens.Count;
                    if (Input.MenuUp.Pressed) indice = (indice + itens.Count - 1) % itens.Count;
                    if (antes != indice) Audio.Play("event:/ui/main/rollover_down");
                    if (abre >= 1f && Input.MenuConfirm.Pressed && bussola != null) {
                        bool tirar = Bussola.Escolhido == Atual.Chave;
                        bussola.Escolher(tirar ? null : Atual.Chave);
                        if (!tirar) {
                            MuanlartinsGuiaModule.Ajustes.Bussola = true;
                            fechando = true;
                        }
                        Audio.Play(tirar ? "event:/ui/main/button_back" : "event:/ui/main/button_select");
                    }
                }
                Calcular();
                Enquadrar();
            });
        }

        private void Fechar() {
            level.Paused = false;
            level.PauseLock = false;
            Input.Jump.ConsumeBuffer();
            Input.Dash.ConsumeBuffer();
            Input.CrouchDash.ConsumeBuffer();
            Input.Jump.ConsumePress();
            Input.Dash.ConsumePress();
            Input.Pause.ConsumePress();
            Input.ESC.ConsumePress();
            RemoveSelf();
        }

        public override void Removed(Scene scene) {
            base.Removed(scene);
            if (level.PauseLock) level.PauseLock = level.Paused = false;
        }

        private void Calcular() {
            Grade grade = bussola?.Grade;
            if (grade == null || Atual == null) return;
            if (campoDe != Atual.Chave) {
                campoDe = Atual.Chave;
                campo = null;
                int celula = grade.Celula(Atual.Sala, Atual.Onde);
                tarefa = celula < 0 ? null : Task.Run(() => grade.Calcular(celula));
            }
            if (tarefa != null && tarefa.IsCompleted) {
                campo = tarefa.IsCompletedSuccessfully ? tarefa.Result : null;
                tarefa = null;
            }
        }

        private Vector2 Ela => level.Tracker.GetEntity<Player>()?.Center ?? level.Camera.Position + new Vector2(160f, 90f);

        // Her and the item together when they fit, else the item with its surroundings.
        private void Enquadrar() {
            Vector2 a = Ela, b = Atual?.Onde ?? a;
            float cabe = Math.Min((LARGURA - 260f) / Math.Max(1f, Math.Abs(a.X - b.X)), (ALTURA - 260f) / Math.Max(1f, Math.Abs(a.Y - b.Y)));
            bool juntos = cabe >= 0.14f;
            float z = juntos ? Calc.Clamp(cabe, 0.14f, 0.9f) : 0.32f;
            Vector2 c = juntos ? (a + b) / 2f : b;
            if (zoom == 0f) {
                zoom = z;
                centro = c;
            }
            float passo = 1f - (float) Math.Pow(0.0005, Engine.RawDeltaTime);
            zoom += (z - zoom) * passo;
            centro += (c - centro) * passo;
        }

        private Vector2 NaTela(Vector2 p) => (p - centro) * zoom + new Vector2(LARGURA / 2f, ALTURA / 2f);

        private static void Ret(float x0, float y0, float x1, float y1, Color cor) {
            x0 = Math.Max(0f, x0);
            y0 = Math.Max(0f, y0);
            x1 = Math.Min(LARGURA, x1);
            y1 = Math.Min(ALTURA, y1);
            if (x1 > x0 && y1 > y0) Draw.Rect(x0, y0, x1 - x0, y1 - y0, cor);
        }

        public override void Render() {
            base.Render();
            MuanlartinsGuiaModule.Seguro("desenho do mapa", () => {
                float a = Ease.CubeOut(abre);
                Draw.Rect(-10f, -10f, 1940f, 1100f, Desenho.Fundo * (0.96f * a));
                if (abre < 1f) return;
                Salas();
                Draw.Rect(LARGURA, 0f, 1920f - LARGURA + 10f, 1090f, Calc.HexToColor("1c1930"));
                Lista();
            });
        }

        private void Salas() {
            Grade grade = bussola?.Grade;
            if (grade == null) return;
            foreach (Sala s in grade.Salas) {
                Vector2 p = NaTela(new Vector2(s.X * 8, s.Y * 8)), q = NaTela(new Vector2((s.X + s.L) * 8, (s.Y + s.A) * 8));
                if (q.X < 0 || q.Y < 0 || p.X > LARGURA || p.Y > ALTURA) continue;
                bool aqui = s.Nome == level.Session.Level;
                Ret(p.X, p.Y, q.X, q.Y, Calc.HexToColor(aqui ? "4a4478" : "2f2a4d"));
                foreach (Rectangle r in s.Paredes) {
                    Vector2 m = NaTela(new Vector2(r.X * 8, r.Y * 8)), n = NaTela(new Vector2(r.Right * 8, r.Bottom * 8));
                    Ret(m.X, m.Y, n.X, n.Y, Calc.HexToColor(aqui ? "8f86c4" : "6a6296"));
                }
                Color borda = Calc.HexToColor("171427");
                Ret(p.X, p.Y, q.X, p.Y + 1.5f, borda);
                Ret(p.X, p.Y, p.X + 1.5f, q.Y, borda);
            }
            Vector2 ela = Ela;
            int celula = grade.Celula(level.Session.Level, ela);
            if (campo != null && celula >= 0 && campo.Custo[celula] != int.MaxValue) {
                Color cor = Desenho.Cor(Atual.Tipo);
                Vector2 antes = NaTela(grade.Centro(celula));
                int k = 0;
                for (int c = campo.Proxima[celula]; c >= 0; c = campo.Proxima[c]) {
                    if (++k % 3 != 0 && campo.Proxima[c] >= 0) continue;
                    Vector2 agora = NaTela(grade.Centro(c));
                    if (NoMapa(antes) && NoMapa(agora)) Draw.Line(antes, agora, cor, 5f);
                    antes = agora;
                }
            }
            foreach (Item i in itens) {
                if (i == Atual) continue;
                Vector2 p = NaTela(i.Onde);
                if (NoMapa(p)) Desenho.Icone(i.Tipo, p, 34f, 0.75f);
            }
            Vector2 eu = NaTela(ela);
            if (NoMapa(eu)) {
                Draw.Rect(eu.X - 11f, eu.Y - 11f, 22f, 22f, Color.Black);
                Draw.Rect(eu.X - 8f, eu.Y - 8f, 16f, 16f, Color.White);
                Desenho.Texto("você", eu + new Vector2(0f, 30f), 0.42f, Color.White, 0.5f);
            }
            if (Atual != null) {
                Vector2 p = NaTela(Atual.Onde);
                float r = 44f + 5f * (float) Math.Sin(Scene.RawTimeActive * 5f);
                Draw.Circle(p, r, Desenho.Cor(Atual.Tipo), 5f, 24);
                Desenho.Icone(Atual.Tipo, p, 56f);
            }
        }

        private static bool NoMapa(Vector2 p) => p.X > 20f && p.Y > 20f && p.X < LARGURA - 20f && p.Y < ALTURA - 20f;

        private void Lista() {
            AreaKey area = level.Session.Area;
            ActiveFont.Draw(Dialog.Clean(AreaData.Get(area).Name), new Vector2(LISTA, 70f), new Vector2(0f, 0.5f), Vector2.One * 0.9f, Color.White);
            if (itens.Count == 0) {
                ActiveFont.Draw("Não falta nada neste lado.", new Vector2(LISTA, 150f), new Vector2(0f, 0.5f), Vector2.One * 0.6f, Desenho.Apagado);
                Controles("Voltar", null);
                return;
            }
            string resumo = "Falta " + Itens.Resumo(itens);
            ActiveFont.Draw(resumo, new Vector2(LISTA, 128f), new Vector2(0f, 0.5f), Vector2.One * Math.Min(0.5f, (FIM - LISTA) / ActiveFont.Measure(resumo).X), Desenho.Apagado);

            int primeira = Calc.Clamp(indice - LINHAS / 2, 0, Math.Max(0, itens.Count - LINHAS));
            float y = 200f;
            for (int i = primeira; i < Math.Min(itens.Count, primeira + LINHAS); i++, y += 54f) {
                Item item = itens[i];
                bool aqui = i == indice;
                if (aqui) Draw.Rect(LISTA - 20f, y - 26f, FIM - LISTA + 30f, 52f, Calc.HexToColor("3a3463"));
                Desenho.Icone(item.Tipo, new Vector2(LISTA + 18f, y), 40f);
                ActiveFont.Draw(item.Nome, new Vector2(LISTA + 56f, y), new Vector2(0f, 0.5f), Vector2.One * 0.55f, aqui ? Color.White : Desenho.Apagado);
                if (Bussola.Escolhido == item.Chave)
                    ActiveFont.Draw("seguindo", new Vector2(FIM - 6f, y), new Vector2(1f, 0.5f), Vector2.One * 0.42f, Desenho.Cor(item.Tipo));
            }
            y = 200f + LINHAS * 54f + 16f;
            Item a = Atual;
            ActiveFont.Draw("Comece em: " + Itens.NomeDaSecao(area, a.Secao), new Vector2(LISTA, y), new Vector2(0f, 0.5f), Vector2.One * 0.52f, Desenho.Cor(a.Tipo));
            y += 46f;
            if (a.Dica != "")
                foreach (string linha in Desenho.Quebrar(a.Dica, FIM - LISTA, 0.46f)) {
                    ActiveFont.Draw(linha, new Vector2(LISTA, y), new Vector2(0f, 0.5f), Vector2.One * 0.46f, Color.White);
                    y += 34f;
                }
            Controles("Voltar", Bussola.Escolhido == a.Chave ? "Parar de seguir" : "Seguir");
        }

        private static void Controles(string voltar, string confirmar) {
            float x = FIM;
            ButtonUI.Render(new Vector2(x, 1030f), voltar, Input.MenuCancel, 0.5f, 1f);
            if (confirmar == null) return;
            x -= ButtonUI.Width(voltar, Input.MenuCancel) * 0.5f + 32f;
            ButtonUI.Render(new Vector2(x, 1030f), confirmar, Input.MenuConfirm, 0.5f, 1f);
        }
    }
}
