// The chapter as a grid of 8x8 tiles, room by room, and the cheapest way through it to a point: what the compass and
// the map draw. It knows walls, not moves: a path says which rooms to cross, never that a jump is possible. Walls cost
// a lot instead of being closed (a few secrets are sealed in the map and opened by an entity), and so do key doors, so
// a way around one wins (chapter 5's heart needs the key saved). Rooms that don't touch are never joined: past a
// cutscene's teleport the answer is "no way", and the guide names the checkpoint to start from.

using System;
using System.Collections.Generic;
using Microsoft.Xna.Framework;
using Monocle;

namespace Celeste.Mod.MuanlartinsGuia {
    public sealed class Sala {
        public string Nome;
        public int X, Y, L, A; // in tiles
        public int Base; // its first cell
        public bool SemDescer;
        public List<Rectangle> Paredes; // solid runs, in tiles from the map's origin
    }

    /// <summary>For every cell, what's left to the target and the next cell towards it (-1: none).</summary>
    public sealed class Campo {
        public int[] Custo;
        public int[] Proxima;
    }

    public sealed class Grade {
        private const int PAREDE = 400, TRANCA = 60;
        private static readonly int[] DX = { 1, -1, 0, 0 }, DY = { 0, 0, 1, -1 };

        public readonly List<Sala> Salas = new List<Sala>();
        private readonly Dictionary<string, Sala> porNome = new Dictionary<string, Sala>();
        private readonly short[] custo;
        private readonly short[] salaDe;
        public readonly int Total;

        public Grade(MapData mapa) {
            foreach (LevelData nivel in mapa.Levels) {
                if (nivel.Dummy) continue;
                Rectangle b = nivel.Bounds;
                var sala = new Sala {
                    Nome = nivel.Name, X = Chao(b.X), Y = Chao(b.Y), L = b.Width / 8, A = (b.Height + 7) / 8, // the game trims a 184 px room to 180
                    Base = Total, SemDescer = nivel.DisableDownTransition
                };
                Total += sala.L * sala.A;
                Salas.Add(sala);
                porNome[sala.Nome] = sala;
            }
            custo = new short[Total];
            salaDe = new short[Total];
            for (int s = 0; s < Salas.Count; s++) Ler(mapa.Get(Salas[s].Nome), Salas[s], (short) s);
        }

        private static int Chao(int px) => (int) Math.Floor(px / 8.0);

        private void Ler(LevelData nivel, Sala sala, short indice) {
            string[] linhas = (nivel.Solids ?? "").Replace("\r", "").Split('\n');
            sala.Paredes = new List<Rectangle>();
            var abertas = new Dictionary<(int, int), int>(); // a run still growing downwards, by its x and width
            for (int j = 0; j < sala.A; j++) {
                string linha = j < linhas.Length ? linhas[j] : "";
                var agora = new Dictionary<(int, int), int>();
                int inicio = -1;
                for (int i = 0; i <= sala.L; i++) {
                    bool solido = i < sala.L && i < linha.Length && linha[i] != '0';
                    if (i < sala.L) {
                        int c = sala.Base + j * sala.L + i;
                        custo[c] = (short) (solido ? PAREDE : 1);
                        salaDe[c] = indice;
                    }
                    if (solido && inicio < 0) inicio = i;
                    if (!solido && inicio >= 0) {
                        var chave = (inicio, i - inicio);
                        if (abertas.TryGetValue(chave, out int k)) {
                            Rectangle r = sala.Paredes[k];
                            r.Height++;
                            sala.Paredes[k] = r;
                        } else {
                            k = sala.Paredes.Count;
                            sala.Paredes.Add(new Rectangle(sala.X + inicio, sala.Y + j, i - inicio, 1));
                        }
                        agora[chave] = k;
                        inicio = -1;
                    }
                }
                abertas = agora;
            }
            foreach (EntityData e in nivel.Entities) {
                if (e.Name != "lockBlock") continue;
                int x = (int) e.Position.X / 8, y = (int) e.Position.Y / 8;
                for (int j = y; j < y + 4; j++)
                    for (int i = x; i < x + 4; i++)
                        if (i >= 0 && j >= 0 && i < sala.L && j < sala.A && custo[sala.Base + j * sala.L + i] == 1)
                            custo[sala.Base + j * sala.L + i] = TRANCA;
            }
        }

        public Sala SalaDaCelula(int c) => Salas[salaDe[c]];

        /// <summary>The middle of a cell, in the level's pixels.</summary>
        public Vector2 Centro(int c) {
            Sala s = SalaDaCelula(c);
            int k = c - s.Base;
            return new Vector2((s.X + k % s.L) * 8 + 4, (s.Y + k / s.L) * 8 + 4);
        }

        /// <summary>The open cell nearest a point of a room (its own cell when it's open), or -1.</summary>
        public int Celula(string nome, Vector2 ponto) {
            if (nome == null || !porNome.TryGetValue(nome, out Sala s)) return -1;
            int x = Calc.Clamp((int) Math.Floor(ponto.X / 8) - s.X, 0, s.L - 1);
            int y = Calc.Clamp((int) Math.Floor(ponto.Y / 8) - s.Y, 0, s.A - 1);
            for (int raio = 0; raio < 6; raio++)
                for (int j = -raio; j <= raio; j++)
                    for (int i = -raio; i <= raio; i++) {
                        if (Math.Max(Math.Abs(i), Math.Abs(j)) != raio) continue;
                        int cx = x + i, cy = y + j;
                        if (cx < 0 || cy < 0 || cx >= s.L || cy >= s.A) continue;
                        if (custo[s.Base + cy * s.L + cx] == 1) return s.Base + cy * s.L + cx;
                    }
            return s.Base + y * s.L + x;
        }

        private int Vizinha(int c, int d) {
            Sala s = Salas[salaDe[c]];
            int k = c - s.Base, x = k % s.L + DX[d], y = k / s.L + DY[d];
            if (x >= 0 && y >= 0 && x < s.L && y < s.A) return s.Base + y * s.L + x;
            x += s.X;
            y += s.Y;
            foreach (Sala o in Salas)
                if (o != s && x >= o.X && y >= o.Y && x < o.X + o.L && y < o.Y + o.A)
                    return o.Base + (y - o.Y) * o.L + (x - o.X);
            return -1;
        }

        // Going down from a room that closes its floor is a death, not a way.
        private bool Fechado(int de, int para, int d) => d == 2 && salaDe[de] != salaDe[para] && Salas[salaDe[de]].SemDescer;

        /// <summary>The way to `alvo` from every cell; or, with `saindo`, how far every cell is from it.</summary>
        public Campo Calcular(int alvo, bool saindo = false) {
            var campo = new Campo { Custo = new int[Total], Proxima = new int[Total] };
            Array.Fill(campo.Custo, int.MaxValue);
            Array.Fill(campo.Proxima, -1);
            var fila = new PriorityQueue<int, int>();
            campo.Custo[alvo] = 0;
            fila.Enqueue(alvo, 0);
            while (fila.TryDequeue(out int c, out int ate)) {
                if (ate != campo.Custo[c]) continue;
                for (int d = 0; d < 4; d++) {
                    int n = Vizinha(c, d);
                    if (n < 0) continue;
                    // Towards the target the step is n -> c, the other way round from the one being looked at.
                    if (saindo ? Fechado(c, n, d) : Fechado(n, c, d ^ 1)) continue;
                    int novo = ate + (saindo ? custo[n] : custo[c]);
                    if (novo >= campo.Custo[n]) continue;
                    campo.Custo[n] = novo;
                    campo.Proxima[n] = c;
                    fila.Enqueue(n, novo);
                }
            }
            return campo;
        }
    }
}
