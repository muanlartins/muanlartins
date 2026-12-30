// What a chapter's side still misses, by the save: the A side's crystal heart, cassette, red strawberries and, in
// chapter 7, the gems its heart asks for. Where each one is comes from the game's own map; the checkpoint to start from,
// from the game's own count (strawberries and cassette) or, for the hearts, from SECAO_DO_CORACAO. The tricks were read
// in the game's code and maps (README.md says where).

using System.Collections.Generic;
using System.Linq;
using Microsoft.Xna.Framework;

namespace Celeste.Mod.MuanlartinsGuia {
    public enum Tipo { Coracao, Fita, Gema, Morango }

    public sealed class Item {
        public Tipo Tipo;
        public string Sala;
        public Vector2 Onde; // in the level's pixels
        public int Secao; // 0 is the chapter's start, 1 its first checkpoint...
        public int Numero; // a gem's or a strawberry's
        public string Dica = "";
        public EntityID Id;
        public bool Espera; // can't be taken yet (chapter 7's heart without its gems)

        public string Chave => Tipo + "/" + Id;

        public string Nome => Tipo switch {
            Tipo.Coracao => "Coração",
            Tipo.Fita => "Fita",
            Tipo.Gema => "Gema " + (Numero + 1),
            _ => "Morango " + (Secao + 1) + "-" + (Numero + 1)
        };
    }

    public static class Itens {
        private const string SENHA = "cima, esquerda, baixo-direita, cima-direita, esquerda, cima-esquerda";

        private static readonly Dictionary<int, int> SECAO_DO_CORACAO = new Dictionary<int, int> {
            { 1, 1 }, { 2, 0 }, { 3, 1 }, { 4, 1 }, { 5, 1 }, { 6, 2 }, { 7, 6 }, { 9, 3 }
        };

        private static readonly Dictionary<int, string> DICA_DO_CORACAO = new Dictionary<int, string> {
            { 1, "Na sala do satélite, dê seis dashes na ordem das luzes: " + SENHA + "." },
            { 2, "Fica acima do começo da fase. Suba pela borda entre duas telas: cada troca de tela devolve o dash." },
            { 3, "Aperte o botão da bagunça vermelha e volte por dentro até a primeira sala depois da porta vermelha: se você sair, ela tranca. Lá, suba pelo buraco do teto e siga pra direita, atrás da parede falsa." },
            { 4, "À direita do Templo, uma parede falsa esconde a subida. Fique agachado no bloco branco por 3 segundos: você passa pra trás do cenário e sobe por lá." },
            { 5, "Pegue a chave e não gaste na primeira tranca. Volte pra esquerda na bolha e suba pela passagem do teto. Na sala da estátua, dê um dash no chão: a chave abre a porta lá embaixo." },
            { 6, "Acenda as quatro tochas com dashes. A primeira: " + SENHA + ". A segunda troca esquerda e direita, a terceira troca cima e baixo, a quarta troca os dois." },
            { 7, "Pede as seis gemas. Elas ficam no save, então dá pra pegar uma por visita. Depois, chegue perto do pedestal nos 3000 m." },
            { 9, "É o fim da fase." }
        };

        private static readonly Dictionary<int, string> DICA_DA_FITA = new Dictionary<int, string> {
            { 2, "Só depois de quebrar o espelho: aí dá pra atravessar os blocos de sonho." },
            { 3, "Fica à esquerda da sala da chave, atrás de uma parede que quebra." }
        };

        public static List<Item> Faltando(AreaKey area, bool morangos) {
            var itens = new List<Item>();
            SaveData save = SaveData.Instance;
            if (save == null || area.Mode != AreaMode.Normal || area.ID < 0 || area.ID > 10) return itens;
            AreaData dados = AreaData.Get(area);
            MapData mapa = dados?.Mode[0]?.MapData;
            AreaStats estado = save.Areas_Safe[area.ID]; // never GetAreaStatsFor: it misses the game's own chapters
            if (mapa == null || estado == null) return itens;

            bool coracao = !estado.Modes[0].HeartGem, fita = !estado.Cassette;
            int gemas = 0;
            foreach (LevelData nivel in mapa.Levels) {
                foreach (EntityData e in nivel.Entities) {
                    var item = new Item {
                        Sala = nivel.Name, Onde = nivel.Position + e.Position, Id = new EntityID(nivel.Name, e.ID)
                    };
                    switch (e.Name) {
                        case "blackGem":
                        case "dreamHeartGem":
                        case "birdForsakenCityGem":
                        case "reflectionHeartStatue":
                            if (!coracao || !SECAO_DO_CORACAO.ContainsKey(area.ID)) continue;
                            if (area.ID == 2 && nivel.Name == "end_s1") continue; // no way leads to it
                            item.Tipo = Tipo.Coracao;
                            item.Secao = SECAO_DO_CORACAO[area.ID];
                            DICA_DO_CORACAO.TryGetValue(area.ID, out item.Dica);
                            break;
                        case "cassette":
                            if (!fita) continue;
                            item.Tipo = Tipo.Fita;
                            item.Secao = System.Math.Max(0, dados.CassetteCheckpointIndex);
                            DICA_DA_FITA.TryGetValue(area.ID, out item.Dica);
                            break;
                        case "summitgem":
                            int numero = e.Int("gem");
                            if (!coracao || save.SummitGems != null && save.SummitGems[numero]) continue;
                            item.Tipo = Tipo.Gema;
                            item.Numero = item.Secao = numero;
                            gemas++;
                            break;
                        default:
                            continue;
                    }
                    item.Dica ??= "";
                    itens.Add(item);
                }
            }
            if (morangos) {
                foreach (EntityData e in mapa.Strawberries) {
                    var id = new EntityID(e.Level.Name, e.ID);
                    if (e.Bool("moon") || estado.Modes[0].Strawberries.Contains(id)) continue;
                    itens.Add(new Item {
                        Tipo = Tipo.Morango, Sala = e.Level.Name, Onde = e.Level.Position + e.Position, Id = id,
                        Secao = e.Int("checkpointID"), Numero = e.Int("order"),
                        Dica = e.Bool("winged") ? "Tem asas: foge se você der dash." : ""
                    });
                }
            }
            foreach (Item item in itens)
                if (area.ID == 7 && item.Tipo == Tipo.Coracao && gemas > 0) item.Espera = true;
            return itens.OrderBy(i => i.Tipo).ThenBy(i => i.Secao).ThenBy(i => i.Numero).ToList();
        }

        /// <summary>The name the chapter's card gives a section.</summary>
        public static string NomeDaSecao(AreaKey area, int secao) {
            CheckpointData[] pontos = AreaData.Get(area)?.Mode[(int) area.Mode]?.Checkpoints;
            if (secao <= 0 || pontos == null || secao > pontos.Length) return Dialog.Clean("overworld_start");
            return Dialog.Clean(pontos[secao - 1].Name);
        }

        /// <summary>The section that starts at a room: 0 for no checkpoint, -1 for a room that starts none.</summary>
        public static int SecaoDaSala(AreaKey area, string sala) {
            if (sala == null) return 0;
            CheckpointData[] pontos = AreaData.Get(area)?.Mode[(int) area.Mode]?.Checkpoints;
            for (int i = 0; pontos != null && i < pontos.Length; i++)
                if (pontos[i].Level == sala) return i + 1;
            return -1;
        }

        public static string Resumo(IEnumerable<Item> itens) {
            var partes = new List<string>();
            int gemas = 0, morangos = 0;
            foreach (Item i in itens) {
                if (i.Tipo == Tipo.Coracao) partes.Add("coração");
                if (i.Tipo == Tipo.Fita) partes.Add("fita");
                if (i.Tipo == Tipo.Gema) gemas++;
                if (i.Tipo == Tipo.Morango) morangos++;
            }
            if (gemas > 0) partes.Add(gemas == 1 ? "1 gema" : gemas + " gemas");
            if (morangos > 0) partes.Add(morangos == 1 ? "1 morango" : morangos + " morangos");
            if (partes.Count < 2) return string.Concat(partes);
            return string.Join(", ", partes.Take(partes.Count - 1)) + " e " + partes[^1];
        }
    }
}
