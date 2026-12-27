using System.Collections.Generic;
using Terraria;
using Terraria.ID;

namespace Diretor;

/// <summary>
/// A biome's neighbourhood: its ground, a house for each resident who likes living there (the groups the wiki's
/// happiness guide recommends after Plantera), built in the biome's own furniture, and the biome's Teleportation Pylon
/// between the first two, which a resident sells once two are happy there. A photo.
/// </summary>
public record Bairro(int Grama, int Meio, int Fundo, Tema Tema, string Pilar, int[] Moradores, System.Action<Player> Zona);

public class BairroCena : Cena
{
	public static readonly Dictionary<string, Bairro> Todos = new()
	{
		["floresta"] = new(TileID.Grass, TileID.Dirt, TileID.Dirt, Tema.Madeira, "TeleportationPylonPurity", new int[] { NPCID.BestiaryGirl, NPCID.Golfer, NPCID.Merchant }, p => { }),
		["selva"] = new(TileID.JungleGrass, TileID.Mud, TileID.Mud, Tema.Prefixo("RichMahogany"), "TeleportationPylonJungle", new int[] { NPCID.Dryad, NPCID.Painter, NPCID.WitchDoctor }, p => p.ZoneJungle = true),
		["oceano"] = new(TileID.Sand, TileID.Sand, TileID.Sandstone, Tema.Prefixo("PalmWood"), "TeleportationPylonOcean", new int[] { NPCID.Stylist, NPCID.Angler, NPCID.Pirate }, p => p.ZoneBeach = true),
		["deserto"] = new(TileID.Sand, TileID.Sand, TileID.Sandstone, Tema.Arenito, "TeleportationPylonDesert", new int[] { NPCID.Nurse, NPCID.DyeTrader, NPCID.ArmsDealer }, p => p.ZoneDesert = true),
		["neve"] = new(TileID.SnowBlock, TileID.SnowBlock, TileID.IceBlock, Tema.Prefixo("BorealWood"), "TeleportationPylonSnow", new int[] { NPCID.TaxCollector, NPCID.Steampunker, NPCID.Cyborg }, p => p.ZoneSnow = true),
		["sagrado"] = new(TileID.HallowedGrass, TileID.Dirt, TileID.Pearlstone, Tema.Prefixo("Pearlwood"), "TeleportationPylonHallow", new int[] { NPCID.PartyGirl, NPCID.Wizard }, p => p.ZoneHallow = true),
		["cogumelo"] = new(TileID.MushroomGrass, TileID.Mud, TileID.Mud, Tema.Cogumelo, "TeleportationPylonMushroom", new int[] { NPCID.Guide, NPCID.Clothier, NPCID.Truffle }, p => p.ZoneGlowshroom = true),
	};

	private const int Largura = 11, Altura = 7, Vao = 6, Raio = 110;
	private readonly Bairro bairro;
	private readonly List<NPC> criados = new();
	private readonly List<Microsoft.Xna.Framework.Vector2> lugares = new();

	public BairroCena(Bairro bairro)
	{
		this.bairro = bairro;
		Foto = true;
		// The sky and the background fade into the biome's over a few seconds: the photo waits for them.
		Duracao = 300;
	}

	public override void Montar(Player p)
	{
		Palco.Escolher();
		var b = bairro;
		// Wide enough that the game, counting the blocks around the character, sees the biome and draws its background.
		Palco.Terreno(Palco.X - Raio, Palco.X + Raio, Palco.Chao, b.Grama, b.Fundo, b.Meio);
		int casas = b.Moradores.Length;
		int total = casas * Largura + (casas - 1) * Vao;
		int x0 = Palco.X - total / 2, chao = Palco.Chao;
		// The world's own residents out of the way: only this neighbourhood's in the picture.
		foreach (var npc in Main.npc)
			if (npc.active && npc.townNPC && System.Math.Abs(npc.Center.X / 16 - Palco.X) < 70)
				npc.position.X = (Palco.X - 200) * 16;
		for (int i = 0; i < casas; i++)
		{
			int cx = x0 + i * (Largura + Vao);
			Casa(cx, chao, b.Tema, i % 2 == 0);
			var npc = Main.npc[NPC.NewNPC(NPC.GetBossSpawnSource(p.whoAmI), (cx + Largura / 2) * 16 + 8, (chao - 1) * 16, b.Moradores[i])];
			npc.homeTileX = cx + Largura / 2;
			npc.homeTileY = chao - 1;
			npc.homeless = false;
			npc.direction = i % 2 == 0 ? 1 : -1;
			criados.Add(npc);
			lugares.Add(npc.position);
		}
		// The pylon in the first gap.
		Palco.Item(b.Pilar, x0 + Largura + Vao / 2 - 1, chao - 1);
		// Hidden in the biome, out of the picture.
		Levar(p, Palco.X + 60, chao);
		Camera = Palco.Mundo(Palco.X, chao - 6);
		Recorte = Palco.Area(x0 - 3, chao - Altura - 6, x0 + total + 2, chao + 2);
	}

	/// <summary>A small house the game accepts: frame and walls, a door, a table with its candle, a chair, a bed.</summary>
	private static void Casa(int x0, int chao, Tema t, bool portaDireita)
	{
		int x1 = x0 + Largura - 1, piso = chao - 1, topo = piso - Altura + 1;
		for (int x = x0 + 1; x <= x1 - 1; x++)
			for (int y = topo + 1; y <= piso - 1; y++)
				Palco.ParedeDe(t.Parede, x, y);
		for (int x = x0; x <= x1; x++)
		{
			Palco.BlocoDe(t.Bloco, x, topo);
			Palco.BlocoDe(t.Bloco, x, piso);
		}
		int porta = portaDireita ? x1 : x0;
		for (int y = topo; y <= piso; y++)
		{
			Palco.BlocoDe(t.Bloco, x0, y);
			Palco.BlocoDe(t.Bloco, x1, y);
		}
		for (int y = piso - 3; y <= piso - 1; y++)
			Palco.Esvaziar(porta, y);
		// The roof, one step in.
		for (int x = x0 + 1; x <= x1 - 1; x++)
			Palco.BlocoDe(t.Bloco, x, topo - 1);
		Palco.Item(t.Porta, porta, piso - 1);
		Palco.Item(t.Cama, portaDireita ? x0 + 1 : x1 - 4, piso - 1, portaDireita ? 1 : -1);
		Palco.Item(t.Mesa, portaDireita ? x0 + 6 : x0 + 2, piso - 1);
		Palco.Item(t.Cadeira, x0 + 5, piso - 1, portaDireita ? 1 : -1);
		Palco.Item(t.Vela, portaDireita ? x0 + 7 : x0 + 3, piso - 3);
	}

	public override void Zona(Player p)
	{
		bairro.Zona(p);
	}

	/// <summary>Each resident held at home, standing, while the background fades in.</summary>
	public override void Passo(Player p, int t)
	{
		for (int i = 0; i < criados.Count; i++)
		{
			criados[i].position = lugares[i];
			criados[i].velocity = Microsoft.Xna.Framework.Vector2.Zero;
			criados[i].direction = criados[i].spriteDirection = i % 2 == 0 ? 1 : -1;
		}
	}

	public override void Desmontar()
	{
		// The ground made plain again, wider than the stage's own cleanup reaches.
		Palco.Terreno(Palco.X - Raio, Palco.X + Raio, Palco.Chao);
		foreach (var npc in criados)
			npc.active = false;
		criados.Clear();
		lugares.Clear();
	}
}
