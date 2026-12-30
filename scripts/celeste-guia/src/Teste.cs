#if TESTE
// Pictures and a report from the isolated copy (scripts/celeste-tas/README.md), never shipped: with GUIA_TESTE set to a
// folder, it makes up a save, walks through ROTEIRO and closes the game. relatorio.txt has, for every item of every A
// side, the rooms from the checkpoint the guide says to start from.
using System;
using System.Collections;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Reflection;
using Microsoft.Xna.Framework;
using Microsoft.Xna.Framework.Graphics;
using Monocle;

namespace Celeste.Mod.MuanlartinsGuia {
    public static class Teste {
        private static string pasta, foto;
        private static IEnumerator passos;
        private static float espera;
        private static bool acabou;
        private static Microsoft.Xna.Framework.Input.Keys tecla;

        public static void Ligar() {
            pasta = Environment.GetEnvironmentVariable("GUIA_TESTE");
            if (string.IsNullOrEmpty(pasta)) return;
            if (Everest.PathGame.Contains("steamapps")) throw new Exception("not in Steam's folder");
            On.Monocle.Engine.Update += (orig, self, t) => {
                orig(self, t);
                try { Passo(); } catch (Exception e) { File.AppendAllText(Path.Combine(pasta, "erro.txt"), e + "\n"); acabou = true; Engine.Instance.Exit(); }
            };
            On.Monocle.MInput.KeyboardData.Update += (orig, self) => { orig(self); if (tecla != 0) self.CurrentState = new Microsoft.Xna.Framework.Input.KeyboardState(tecla); };
            On.Monocle.MInput.KeyboardData.UpdateNull += (orig, self) => { orig(self); if (tecla != 0) self.CurrentState = new Microsoft.Xna.Framework.Input.KeyboardState(tecla); };
            On.Monocle.Engine.RenderCore += (orig, self) => {
                orig(self);
                if (foto == null) return;
                GraphicsDevice g = self.GraphicsDevice;
                int l = g.PresentationParameters.BackBufferWidth, a = g.PresentationParameters.BackBufferHeight;
                var cores = new Color[l * a];
                g.GetBackBufferData(cores);
                for (int i = 0; i < cores.Length; i++) cores[i].A = 255;
                using var t = new Texture2D(g, l, a);
                t.SetData(cores);
                using var f = File.Create(Path.Combine(pasta, foto + ".png"));
                t.SaveAsPng(f, l, a);
                foto = null;
            };
        }

        private static void Passo() {
            if (acabou) return;
            if (passos == null) {
                if (Engine.Scene is not Overworld && Engine.Scene is not OverworldLoader) return;
                if (Engine.Scene is OverworldLoader) return;
                passos = Roteiro();
            }
            if (foto != null) return;
            espera -= 1f / 60f;
            if (espera > 0f) return;
            if (passos.MoveNext()) espera = Convert.ToSingle(passos.Current ?? 0f);
        }

        private static void Save() {
            SaveData.InitializeDebugMode();
            SaveData s = SaveData.Instance;
            s.CheatMode = false;
            s.DebugMode = false;
            s.UnlockedAreas_Safe = 10;
            foreach (AreaStats a in s.Areas_Safe) {
                a.Cassette = a.ID == 3 || a.ID == 5;
                a.Modes[0].Completed = true;
                a.Modes[0].HeartGem = a.ID == 1;
                a.Modes[0].Strawberries.Clear();
                CheckpointData[] p = AreaData.Get(a.ID).Mode[0].Checkpoints;
                foreach (CheckpointData c in p ?? new CheckpointData[0]) a.Modes[0].Checkpoints.Add(c.Level);
            }
            s.SummitGems = new[] { true, false, false, false, false, false };
        }

        private static IEnumerator Roteiro() {
            Save();
            bool curto = Environment.GetEnvironmentVariable("GUIA_CURTO") == "1"; // only the menus, a quick look
            if (!curto) Relatorio();
            var cenas = new (int area, string ponto)[] { (2, null), (4, "b-00"), (3, "08-a"), (7, "d-00") };
            foreach (var (area, ponto) in curto ? cenas[^1..] : cenas) {
                var sessao = new Session(new AreaKey(area), ponto);
                Engine.Scene = new LevelLoader(sessao);
                yield return 0.5f;
                while (Engine.Scene is not Level) yield return 0.1f;
                yield return 3f;
                var level = (Level) Engine.Scene;
                foto = $"{area}-fase";
                yield return 0.1f;
                level.Add(new Mapa(level));
                yield return 1.5f;
                foto = $"{area}-mapa";
                yield return 0.1f;
                if (area == 4) {
                    var mapa = level.Entities.FindFirst<Mapa>();
                    typeof(Mapa).GetField("indice", BindingFlags.NonPublic | BindingFlags.Instance).SetValue(mapa, 9);
                    yield return 2f;
                    foto = "4-mapa-morango";
                    yield return 0.1f;
                    level.Entities.FindFirst<Bussola>().Escolher(level.Entities.FindFirst<Bussola>().Itens[0].Chave);
                }
                typeof(Mapa).GetField("fechando", BindingFlags.NonPublic | BindingFlags.Instance).SetValue(level.Entities.FindFirst<Mapa>(), true);
                yield return 1f;
                File.AppendAllText(Path.Combine(pasta, "relatorio.txt"), $"depois do mapa {area}: pausado={level.Paused} preso={level.PauseLock}\n");
                if (area == 4) {
                    // Next to the heart: the ring.
                    Bussola b = level.Entities.FindFirst<Bussola>();
                    sessao = new Session(new AreaKey(4), "b-00") { Level = "b-sec", FirstLevel = false, StartedFromBeginning = false };
                    sessao.RespawnPoint = sessao.LevelData.Spawns.OrderBy(p => (p - b.Alvo.Onde).Length()).First();
                    Engine.Scene = new LevelLoader(sessao, sessao.RespawnPoint);
                    yield return 0.5f;
                    while (Engine.Scene is not Level) yield return 0.1f;
                    yield return 3f;
                    level = (Level) Engine.Scene;
                    Player p1 = level.Tracker.GetEntity<Player>();
                    foto = "4-sala-do-coracao";
                    yield return 0.1f;
                    p1.Position = level.Entities.FindFirst<Bussola>().Alvo.Onde + new Vector2(-60f, 0f);
                    yield return 0.4f;
                    foto = "4-anel";
                    yield return 0.1f;
                    level.Pause();
                    yield return 1f;
                    foto = "4-pausa";
                    yield return 0.1f;
                }
            }
            // The keys: M opens, Down moves, C follows and closes without a jump, M and X open and close, N turns it off.
            {
                var level = (Level) Engine.Scene;
                Bussola b = level.Entities.FindFirst<Bussola>();
                void Diz(string s) => File.AppendAllText(Path.Combine(pasta, "relatorio.txt"),
                    $"tecla {s}: mapa={level.Entities.FindFirst<Mapa>() != null} pausado={level.Paused} seguindo={Bussola.Escolhido} bussola={MuanlartinsGuiaModule.Ajustes.Bussola} estado={level.Tracker.GetEntity<Player>().StateMachine.State} vel={level.Tracker.GetEntity<Player>().Speed}\n");
                foreach (var k in new[] { "M", "Down", "C", "M", "X", "N", "N" }) {
                    tecla = Enum.Parse<Microsoft.Xna.Framework.Input.Keys>(k);
                    yield return 0.06f;
                    tecla = 0;
                    yield return 0.05f;
                    Diz(k + " logo");
                    yield return 0.5f;
                    Diz(k);
                }
            }
            {
                var level = (Level) Engine.Scene;
                level.Pause();
                yield return 0.8f;
                foto = "7-pausa";
                yield return 0.1f;
                level.Entities.FindFirst<TextMenu>().RemoveSelf();
                var menu = new TextMenu();
                MuanlartinsGuiaModule.Instance.CreateModMenuSection(menu, true, null);
                level.Add(menu);
                yield return 0.8f;
                foto = "opcoes";
                yield return 0.1f;
            }
            SaveData.Instance.LastArea_Safe = new AreaKey(7);
            Engine.Scene = new OverworldLoader(Overworld.StartMode.AreaQuit);
            yield return 1f;
            while (Engine.Scene is not Overworld) yield return 0.1f;
            yield return 4f;
            var mundo = (Overworld) Engine.Scene;
            if (!mundo.IsCurrent<OuiChapterPanel>()) mundo.Goto<OuiChapterPanel>();
            yield return 3f;
            var painel = mundo.GetUI<OuiChapterPanel>();
            var privado = BindingFlags.NonPublic | BindingFlags.Instance;
            typeof(OuiChapterPanel).GetMethod("Swap", privado).Invoke(painel, null);
            yield return 2.5f;
            foto = "7-cartao";
            yield return 0.1f;
            typeof(OuiChapterPanel).GetProperty("option", privado).SetValue(painel, 2);
            yield return 1.5f;
            foto = "7-cartao-2";
            yield return 0.2f;
            acabou = true; Engine.Instance.Exit();
        }

        private static void Relatorio() {
            var linhas = new List<string>();
            linhas.AddRange(GFX.Gui.GetTextures().Keys.Where(k => k.StartsWith("collectables")).Take(60).Select(k => "gui " + k));
            foreach (int area in new[] { 1, 2, 3, 4, 5, 6, 7, 9 }) {
                AreaStats e = SaveData.Instance.Areas_Safe[area];
                bool f = e.Cassette, h = e.Modes[0].HeartGem;
                bool[] g = SaveData.Instance.SummitGems;
                e.Cassette = e.Modes[0].HeartGem = false;
                SaveData.Instance.SummitGems = new bool[6];
                List<Item> itens = Itens.Faltando(new AreaKey(area), true);
                e.Cassette = f;
                e.Modes[0].HeartGem = h;
                SaveData.Instance.SummitGems = g;
                MapData mapa = AreaData.Get(area).Mode[0].MapData;
                var relogio = System.Diagnostics.Stopwatch.StartNew();
                var grade = new Grade(mapa);
                linhas.Add($"## {area}: {itens.Count} itens, {grade.Total} casas, grade {relogio.ElapsedMilliseconds} ms");
                foreach (var grupo in itens.GroupBy(i => i.Secao)) {
                    string sala = grupo.Key == 0 ? mapa.StartLevel().Name : AreaData.Get(area).Mode[0].Checkpoints[grupo.Key - 1].Level;
                    LevelData nivel = mapa.Get(sala);
                    relogio.Restart();
                    Campo campo = grade.Calcular(grade.Celula(sala, nivel.DefaultSpawn ?? nivel.Spawns[0]), true);
                    long ms = relogio.ElapsedMilliseconds;
                    foreach (Item i in grupo) {
                        int c = grade.Celula(i.Sala, i.Onde);
                        var salas = new List<string>();
                        for (int k = c; k >= 0 && campo.Custo[c] != int.MaxValue; k = campo.Proxima[k])
                            if (salas.Count == 0 || salas[^1] != grade.SalaDaCelula(k).Nome) salas.Add(grade.SalaDaCelula(k).Nome);
                        salas.Reverse();
                        linhas.Add($"{i.Nome} [{Itens.NomeDaSecao(new AreaKey(area), i.Secao)}] custo {(campo.Custo[c] == int.MaxValue ? "SEM CAMINHO" : campo.Custo[c].ToString())} ({ms} ms): {string.Join(" > ", salas)}");
                    }
                }
            }
            File.WriteAllLines(Path.Combine(pasta, "relatorio.txt"), linhas);
        }
    }
}
#endif
