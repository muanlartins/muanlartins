// The compass: an arrow where the way to the target leaves the screen, a ring on the target once it's in sight, and a
// card with what it is and how many rooms are left. The target is the one picked on the map or, with none picked, the
// nearest of the section he's in (hearts, tapes and gems before strawberries), then of the ones ahead. The grid and
// the ways are worked out on another thread, so entering a room never waits for them.

using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.Xna.Framework;
using Monocle;

namespace Celeste.Mod.MuanlartinsGuia {
    public sealed class Bussola : Entity {
        private const float MARGEM = 14f; // from the screen's edge, in the game's own pixels
        private const float OLHAR = 0.5f; // how often what's missing is read again, in seconds

        private static AreaKey areaDaGrade;
        private static Task<Grade> tarefaDaGrade;
        private static string escolhido; // the item picked on the map, by its key
        private static int secao;

        public List<Item> Itens { get; private set; } = new List<Item>();
        public Item Alvo { get; private set; }
        public Campo Campo { get; private set; }
        public Grade Grade => tarefaDaGrade != null && tarefaDaGrade.IsCompletedSuccessfully ? tarefaDaGrade.Result : null;
        public static string Escolhido => escolhido;

        private Task<Campo> tarefaDoCampo, tarefaDoPerto;
        private string assinatura = "", salaVista;
        private float olharEm, pulso, aviso;
        private bool refazer = true;
        private int celulaVista = -2, salasFaltando;
        private bool temPonto, noAlvo;
        private Vector2 ponto, direcao;

        public static void Ligar() {
            Everest.Events.Level.OnLoadLevel += AoCarregar;
            Everest.Events.Level.OnEnter += AoEntrar;
            Everest.Events.Level.OnCreatePauseMenuButtons += AoPausar;
        }

        public static void Desligar() {
            Everest.Events.Level.OnLoadLevel -= AoCarregar;
            Everest.Events.Level.OnEnter -= AoEntrar;
            Everest.Events.Level.OnCreatePauseMenuButtons -= AoPausar;
        }

        private static void AoEntrar(Session sessao, bool doSave) {
            escolhido = null;
            secao = Math.Max(0, MuanlartinsGuia.Itens.SecaoDaSala(sessao.Area, sessao.StartCheckpoint));
        }

        private static void AoCarregar(Level level, Player.IntroTypes intro, bool doComeco) {
            MuanlartinsGuiaModule.Seguro("sala", () => {
                AreaKey area = level.Session.Area;
                int nova = MuanlartinsGuia.Itens.SecaoDaSala(area, level.Session.Level);
                if (nova > 0) secao = nova;
                if (area.Mode != AreaMode.Normal || area.ID > 10) return;
                if (tarefaDaGrade == null || areaDaGrade != area) {
                    areaDaGrade = area;
                    MapData mapa = level.Session.MapData;
                    tarefaDaGrade = Task.Run(() => new Grade(mapa));
                }
                if (level.Entities.FindFirst<Bussola>() == null && !level.Entities.ToAdd.Any(e => e is Bussola)) level.Add(new Bussola());
            });
        }

        private static void AoPausar(Level level, TextMenu menu, bool minimo) {
            if (minimo || level.Session.Area.Mode != AreaMode.Normal || level.Session.Area.ID > 10) return;
            var botao = new TextMenu.Button("Mapa do que falta");
            botao.Pressed(() => {
                menu.RemoveSelf();
                level.PauseMainMenuOpen = false;
                level.Add(new Mapa(level));
            });
            menu.Insert(Math.Min(2, menu.Items.Count), botao); // after the title and Resume
        }

        public Bussola() {
            Tag = Tags.HUD | Tags.Global | Tags.TransitionUpdate;
            Depth = 100; // under the game's own HUD
        }

        /// <summary>Follows one item, or goes back to the nearest with null.</summary>
        public void Escolher(string chave) {
            escolhido = chave;
            refazer = true;
            Atualizar(SceneAs<Level>());
        }

        public Item Achar(string chave) => Itens.FirstOrDefault(i => i.Chave == chave);

        public override void Update() {
            base.Update();
            MuanlartinsGuiaModule.Seguro("bussola", () => {
                Level level = SceneAs<Level>();
                pulso += Engine.DeltaTime;
                aviso = Math.Max(0f, aviso - Engine.DeltaTime);
                if (MuanlartinsGuiaModule.Ajustes.Alternar.Pressed) {
                    MuanlartinsGuiaModule.Ajustes.Bussola = !MuanlartinsGuiaModule.Ajustes.Bussola;
                    MuanlartinsGuiaModule.Instance.SaveSettings();
                    aviso = 1.5f;
                }
                if (MuanlartinsGuiaModule.Ajustes.Mapa.Pressed && level.CanPause && !level.InCutscene) {
                    level.Add(new Mapa(level));
                    return;
                }
                Atualizar(level);
            });
        }

        private void Atualizar(Level level) {
            if (level == null) return;
            Player jogador = level.Tracker.GetEntity<Player>();
            olharEm -= Engine.DeltaTime;
            if (olharEm <= 0f || refazer) {
                olharEm = OLHAR;
                Itens = MuanlartinsGuia.Itens.Faltando(level.Session.Area, MuanlartinsGuiaModule.Ajustes.Morangos);
                // One already following her only needs the ground.
                if (jogador != null) {
                    foreach (Follower f in jogador.Leader.Followers)
                        if (f.Entity is Strawberry m) Itens.RemoveAll(i => i.Tipo == Tipo.Morango && i.Id.Equals(m.ID));
                }
                string nova = string.Join(",", Itens.Select(i => i.Chave));
                if (nova != assinatura) {
                    assinatura = nova;
                    refazer = true;
                }
                if (escolhido != null && Achar(escolhido) == null) {
                    escolhido = null;
                    refazer = true;
                }
            }
            Grade grade = Grade;
            if (grade == null || jogador == null || level.Transitioning) return;
            if (salaVista != level.Session.Level) {
                salaVista = level.Session.Level;
                if (escolhido == null) refazer = true;
                celulaVista = -2;
            }
            int celula = grade.Celula(salaVista, jogador.Center);
            if (celula < 0) return;

            if (refazer) {
                refazer = false;
                tarefaDoPerto = null;
                if (escolhido != null) Mirar(grade, Achar(escolhido));
                else if (Itens.Count == 0) Mirar(grade, null);
                else tarefaDoPerto = Task.Run(() => grade.Calcular(celula, saindo: true));
            }
            if (tarefaDoPerto != null && tarefaDoPerto.IsCompleted) {
                Campo perto = tarefaDoPerto.IsCompletedSuccessfully ? tarefaDoPerto.Result : null;
                tarefaDoPerto = null;
                if (perto != null) Mirar(grade, MaisPerto(grade, perto));
            }
            if (tarefaDoCampo != null && tarefaDoCampo.IsCompleted) {
                Campo = tarefaDoCampo.IsCompletedSuccessfully ? tarefaDoCampo.Result : null;
                tarefaDoCampo = null;
                celulaVista = -2;
            }
            Seguir(level, grade, celula);
        }

        private Item MaisPerto(Grade grade, Campo perto) {
            int Custo(Item i) {
                int c = grade.Celula(i.Sala, i.Onde);
                return c < 0 ? int.MaxValue : perto.Custo[c];
            }
            // This section, then the ones ahead, then the ones behind; in each, the strawberries last.
            return Itens.Where(i => !i.Espera)
                .OrderBy(i => i.Secao == secao ? 0 : i.Secao > secao ? i.Secao - secao : 100 + secao - i.Secao)
                .ThenBy(i => i.Tipo == Tipo.Morango)
                .ThenBy(Custo).FirstOrDefault();
        }

        private void Mirar(Grade grade, Item item) {
            if (item != null && Alvo != null && item.Chave == Alvo.Chave && (Campo != null || tarefaDoCampo != null)) return;
            Alvo = item;
            Campo = null;
            tarefaDoCampo = null;
            if (item == null) return;
            int celula = grade.Celula(item.Sala, item.Onde);
            if (celula >= 0) tarefaDoCampo = Task.Run(() => grade.Calcular(celula));
        }

        /// <summary>Walks the way from her cell: where it leaves the screen, and how many rooms it crosses.</summary>
        private void Seguir(Level level, Grade grade, int celula) {
            Vector2 canto = level.Camera.Position;
            temPonto = noAlvo = false;
            if (Campo == null || Alvo == null) return;
            if (Alvo.Sala == level.Session.Level && Dentro(Alvo.Onde, canto, 0f)) {
                noAlvo = true;
                salasFaltando = 0;
                return;
            }
            if (Campo.Custo[celula] == int.MaxValue) return;
            if (celula != celulaVista) {
                celulaVista = celula;
                salasFaltando = 0;
                for (int c = celula, n = Campo.Proxima[c]; n >= 0; c = n, n = Campo.Proxima[n])
                    if (grade.SalaDaCelula(n) != grade.SalaDaCelula(c)) salasFaltando++;
            }
            var rastro = new Queue<Vector2>();
            Sala sala = grade.SalaDaCelula(celula);
            Vector2 onde = grade.Centro(celula);
            rastro.Enqueue(onde);
            for (int c = Campo.Proxima[celula]; c >= 0; c = Campo.Proxima[c]) {
                bool saiu = grade.SalaDaCelula(c) != sala;
                Vector2 p = grade.Centro(c);
                if (!saiu && !Dentro(p, canto, MARGEM)) saiu = true;
                rastro.Enqueue(p);
                if (rastro.Count > 6) rastro.Dequeue();
                onde = p;
                if (saiu) break;
            }
            temPonto = true;
            ponto = new Vector2(Calc.Clamp(onde.X, canto.X + MARGEM, canto.X + 320f - MARGEM), Calc.Clamp(onde.Y, canto.Y + MARGEM, canto.Y + 180f - MARGEM));
            direcao = (onde - rastro.Peek()).SafeNormalize(Vector2.UnitX);
        }

        private static bool Dentro(Vector2 p, Vector2 canto, float margem) =>
            p.X >= canto.X + margem && p.Y >= canto.Y + margem && p.X <= canto.X + 320f - margem && p.Y <= canto.Y + 180f - margem;

        public override void Render() {
            base.Render();
            MuanlartinsGuiaModule.Seguro("desenho", () => {
                Level level = SceneAs<Level>();
                bool ligada = MuanlartinsGuiaModule.Ajustes.Bussola;
                if (aviso > 0f && !ligada) Cartao("Bússola desligada", null, Math.Min(1f, aviso * 3f));
                if (!ligada || level.Paused || level.InCutscene || level.Transitioning || Alvo == null || Campo == null) return;
                if (level.Entities.FindFirst<Mapa>() != null) return;
                Color cor = Desenho.Cor(Alvo.Tipo);
                float bate = 0.5f + 0.5f * (float) Math.Sin(pulso * 5f);
                if (noAlvo) {
                    Vector2 c = level.WorldToScreen(Alvo.Onde);
                    float r = 62f + 8f * bate;
                    Draw.Circle(c, r, Color.Black * 0.6f, 9f, 24);
                    Draw.Circle(c, r, cor, 5f, 24);
                } else if (temPonto) {
                    Vector2 d = SaveData.Instance.Assists.MirrorMode ? new Vector2(-direcao.X, direcao.Y) : direcao;
                    Vector2 p = level.WorldToScreen(ponto) + d * (18f + 12f * bate);
                    Desenho.Seta(p + d * 6f, d, 50f, Color.Black * 0.75f);
                    Desenho.Seta(p, d, 40f, cor);
                    Desenho.Icone(Alvo.Tipo, p - d * 72f, 54f);
                }
                string onde = noAlvo ? "nesta tela"
                    : !temPonto ? "comece em " + MuanlartinsGuia.Itens.NomeDaSecao(level.Session.Area, Alvo.Secao)
                    : salasFaltando == 0 ? "nesta sala" : salasFaltando == 1 ? "na próxima sala" : "a " + salasFaltando + " salas";
                Cartao(Alvo.Nome + ", " + onde, Alvo, 1f);
            });
        }

        private static void Cartao(string texto, Item item, float alfa) {
            const float escala = 0.6f;
            float recuo = item != null ? 66f : 22f, largura = ActiveFont.Measure(texto).X * escala + recuo + 24f;
            float x = 1896f - largura, y = 24f;
            Draw.Rect(x, y, largura, 60f, Desenho.Fundo * (0.82f * alfa));
            if (item != null) {
                Draw.Rect(x, y, 5f, 60f, Desenho.Cor(item.Tipo) * alfa);
                Desenho.Icone(item.Tipo, new Vector2(x + 38f, y + 30f), 44f, alfa);
            }
            ActiveFont.Draw(texto, new Vector2(x + recuo, y + 30f), new Vector2(0f, 0.5f), Vector2.One * escala, Color.White * alfa);
        }
    }
}
