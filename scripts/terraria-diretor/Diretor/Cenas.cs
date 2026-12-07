using System;
using Microsoft.Xna.Framework;
using Terraria;
using Terraria.ID;

namespace Diretor;

/// <summary>A scene: what it builds, how long it runs, where the camera looks, and how it moves the character.</summary>
public abstract class Cena
{
	public string Nome;
	/// <summary>A photo (one frame at `Duracao`) or a clip (from `Inicio` to `Duracao`, in ticks of 1/60 s).</summary>
	public bool Foto;
	public bool Dia = true;
	/// <summary>At night, the moon bright enough that the fight reads.</summary>
	public bool Luar = true;
	public int Inicio;
	public int Duracao = 30;
	/// <summary>The camera's middle, in world pixels; none follows the character.</summary>
	public Vector2? Camera;
	/// <summary>A photo's rectangle, in world pixels.</summary>
	public Rectangle? Recorte;

	public abstract void Montar(Player p);

	public virtual void Passo(Player p, int t)
	{
	}

	public virtual void Controlar(Player p, int t)
	{
	}

	/// <summary>
	/// The biome the boss needs, once the game has worked out the player's (Player.Update): the scene builds the biome's
	/// own blocks, and this keeps a count a few blocks short from sending the boss away.
	/// </summary>
	public virtual void Zona(Player p)
	{
	}

	/// <summary>What the scene made that the cleanup between scenes keeps (residents): gone when it ends.</summary>
	public virtual void Desmontar()
	{
	}

	private int sentido = 1, parado;

	/// <summary>Runs from side to side between two x (world pixels), turning where it gets stuck.</summary>
	protected void Patrulhar(Player p, int t, float esquerda, float direita)
	{
		if (p.Center.X > direita)
			sentido = -1;
		else if (p.Center.X < esquerda)
			sentido = 1;
		if (t > 10 && System.Math.Abs(p.velocity.X) < 0.5f)
		{
			if (++parado > 20)
			{
				sentido = -sentido;
				parado = 0;
			}
		}
		else
			parado = 0;
		p.controlLeft = sentido < 0;
		p.controlRight = sentido > 0;
	}

	/// <summary>Holds jump `duracao` ticks every `periodo` (with wings, it flies that long).</summary>
	protected static void Pular(Player p, int t, int periodo, int duracao, int fase = 0)
	{
		if ((t + fase) % periodo < duracao)
			p.controlJump = true;
	}

	/// <summary>Holds down a moment every `periodo`: through the platform it stands on.</summary>
	protected static void Descer(Player p, int t, int periodo, int fase = 0)
	{
		if ((t + fase) % periodo < 6)
			p.controlDown = true;
	}

	/// <summary>Aims at a target and fires, a press every other tick (a gun that doesn't repeat by itself too).</summary>
	protected static void Atirar(Player p, int t, NPC alvo)
	{
		if (alvo == null)
			return;
		Mirar(alvo.Center);
		p.controlUseItem = t % 2 == 0;
	}

	/// <summary>The nearest living NPC of these types.</summary>
	protected static NPC MaisPerto(Player p, params int[] tipos)
	{
		NPC melhor = null;
		float distancia = float.MaxValue;
		foreach (var npc in Main.npc)
		{
			if (!npc.active || npc.life <= 0 || System.Array.IndexOf(tipos, npc.type) < 0)
				continue;
			float d = Vector2.DistanceSquared(npc.Center, p.Center);
			if (d < distancia)
			{
				distancia = d;
				melhor = npc;
			}
		}
		return melhor;
	}

	/// <summary>Light around the character underground, as a player brings it: the Shine and Night Owl Potions.</summary>
	protected static void Luz(Player p)
	{
		p.AddBuff(BuffID.Shine, 60 * 60 * 30);
		p.AddBuff(BuffID.NightOwl, 60 * 60 * 30);
	}

	protected static void Vestir(Player p, int[] armadura, int[] acessorios, int arma, int municao = 0)
	{
		for (int i = 0; i < p.armor.Length; i++)
			p.armor[i] = new Item();
		for (int i = 0; i < p.inventory.Length; i++)
			p.inventory[i] = new Item();
		for (int i = 0; i < armadura.Length; i++)
			p.armor[i] = new Item(armadura[i]);
		for (int i = 0; i < acessorios.Length; i++)
			p.armor[3 + i] = new Item(acessorios[i]);
		p.inventory[0] = new Item(arma);
		if (municao > 0)
			p.inventory[54] = new Item(municao, 999);
		p.selectedItem = 0;
		p.statLifeMax = 200;
		p.statLife = 200;
	}

	protected static void Levar(Player p, float x, float y)
	{
		p.position = Palco.Mundo(x, y) - new Vector2(p.width / 2f, p.height);
		p.velocity = Vector2.Zero;
		p.fallStart = (int)(p.position.Y / 16f);
	}

	/// <summary>Out of the picture (a photo of a place), far right of the stage.</summary>
	protected static void Esconder(Player p) => Levar(p, Palco.X + 160, Palco.Chao - 40);

	protected static void Mirar(Vector2 mundo)
	{
		Main.mouseX = (int)(mundo.X - Main.screenPosition.X);
		Main.mouseY = (int)(mundo.Y - Main.screenPosition.Y);
	}

	/// <summary>
	/// A 1280×720 camera that follows the fight: between the character and the boss, easing there, never losing the
	/// character (a boss that dashes far goes out of the frame for a moment rather than the camera jumping after it).
	/// </summary>
	protected void Seguir(Player p, NPC alvo, float acima = 0)
	{
		var alvoPos = p.Center - new Vector2(0, acima);
		if (alvo != null)
			alvoPos = (p.Center + alvo.Center) / 2 - new Vector2(0, acima);
		var limite = new Vector2(640 - 120, 360 - 90);
		alvoPos = Vector2.Clamp(alvoPos, p.Center - limite, p.Center + limite);
		var centro = Camera is Vector2 atual ? Vector2.Lerp(atual, alvoPos, 0.08f) : alvoPos;
		Camera = centro;
		Recorte = new Rectangle((int)centro.X - 640, (int)centro.Y - 360, 1280, 720);
	}

	protected static NPC Achar(int tipo)
	{
		foreach (var npc in Main.npc)
			if (npc.active && npc.type == tipo)
				return npc;
		return null;
	}
}

public static class Cenas
{
	public static Cena Criar(string nome) => nome switch
	{
		"olho-arena" => new OlhoArena(),
		"olho-luta" => new OlhoLuta(),
		"casa" => new Casa(),
		"olho-troca" => new OlhoLuta { Troca = true },
		"casa-madeira" => new CasaTema(Tema.Madeira),
		"casa-boreal" => new CasaTema(Tema.Prefixo("BorealWood")),
		"casa-palmeira" => new CasaTema(Tema.Prefixo("PalmWood")),
		"casa-mogno" => new CasaTema(Tema.Prefixo("RichMahogany")),
		"casa-abobora" => new CasaTema(Tema.Prefixo("Pumpkin")),
		"devorador-luta" => new DevoradorLuta(),
		"cerebro-luta" => new CerebroLuta(),
		"esqueletron-luta" => new CalabocoLuta(false),
		"cultista-luta" => new CalabocoLuta(true),
		"parede-luta" => new ParedeLuta(),
		"destruidor-luta" => new MecanicoLuta(MecanicoLuta.Destruidor),
		"gemeos-luta" => new MecanicoLuta(MecanicoLuta.Gemeos),
		"alfa-luta" => new MecanicoLuta(MecanicoLuta.Alfa),
		"plantera-arena" => new PlanteraCena(false),
		"plantera-luta" => new PlanteraCena(true),
		"golem-sala" => new GolemCena(false),
		"golem-luta" => new GolemCena(true),
		"lua-luta" => new LuaLuta(),
		"geleia-rei-luta" => new GeleiaReiLuta(),
		"abelha-luta" => new AbelhaLuta(),
		"cervoclope-luta" => new CervoclopeLuta(),
		"geleia-rainha-luta" => new GeleiaRainhaLuta(),
		"duque-luta" => new DuqueLuta(),
		"imperatriz-luta" => new ImperatrizLuta(),
		"coluna-sol" => new ColunaLuta(ColunaLuta.Sol),
		"coluna-vortice" => new ColunaLuta(ColunaLuta.Vortice),
		"coluna-nebula" => new ColunaLuta(ColunaLuta.Nebula),
		"coluna-po" => new ColunaLuta(ColunaLuta.Po),
		_ when nome.StartsWith("bairro-") && BairroCena.Todos.TryGetValue(nome[7..], out var bairro) => new BairroCena(bairro),
		_ => null,
	};
}

/// <summary>The Eye's arena as the guide builds it: rows of platforms the screen's width, 7 tiles apart, a campfire and a Heart Lantern in the middle, torches.</summary>
public class OlhoArena : Cena
{
	public const int Meia = 30, Vao = 7, Fileiras = 4;

	public OlhoArena()
	{
		Foto = true;
		Duracao = 60;
	}

	public static void Construir()
	{
		Palco.Escolher();
		Palco.Limpar();
		int x = Palco.X, chao = Palco.Chao;
		for (int r = 1; r <= Fileiras; r++)
		{
			int y = chao - Vao * r;
			Palco.Fileira(x - Meia, x + Meia, y, TileID.Platforms);
			for (int tx = x - Meia + 4; tx <= x + Meia - 4; tx += 13)
				Palco.Bloco(tx, y - 1, TileID.Torches);
		}
		Palco.Item(ItemID.Campfire, x - 1, chao - 1);
		Palco.Item(ItemID.HeartLantern, x + 6, chao - Vao + 2);
		Palco.Item(ItemID.HeartLantern, x - 7, chao - Vao + 2);
	}

	public override void Montar(Player p)
	{
		Construir();
		Esconder(p);
		Camera = Palco.Mundo(Palco.X + 0.5f, Palco.Chao - 15);
		Recorte = Palco.Area(Palco.X - Meia - 6, Palco.Chao - Vao * Fileiras - 6, Palco.X + Meia + 6, Palco.Chao + 2);
	}
}

/// <summary>The Eye in that arena, at night: the character runs the ground with the Hermes Boots and shoots, as the guide says.</summary>
public class OlhoLuta : Cena
{
	/// <summary>From just over half its life: the Eye spins in place and opens its mouth.</summary>
	public bool Troca;
	private int sentido = 1;

	public OlhoLuta()
	{
		Dia = false;
		Inicio = 90;
		Duracao = 90 + 600;
	}

	public override void Montar(Player p)
	{
		OlhoArena.Construir();
		Vestir(p, new int[] { ItemID.PlatinumHelmet, ItemID.PlatinumChainmail, ItemID.PlatinumGreaves }, new int[] { ItemID.HermesBoots, ItemID.CloudinaBottle }, ItemID.PlatinumBow, ItemID.JestersArrow);
		Levar(p, Palco.X - 20, Palco.Chao);
		Camera = Palco.Mundo(Palco.X + 0.5f, Palco.Chao - 18);
		Recorte = Palco.Area(Palco.X - OlhoArena.Meia - 8, Palco.Chao - 40, Palco.X + OlhoArena.Meia + 8, Palco.Chao + 2);
		int olho = NPC.NewNPC(NPC.GetBossSpawnSource(p.whoAmI), (Palco.X + 10) * 16, (Palco.Chao - 45) * 16, NPCID.EyeofCthulhu);
		if (Troca)
		{
			Main.npc[olho].life = (int)(Main.npc[olho].lifeMax * 0.53f);
			Inicio = 60;
			Duracao = 60 + 480;
		}
	}

	public override void Controlar(Player p, int t)
	{
		var olho = Achar(NPCID.EyeofCthulhu);
		float esquerda = (Palco.X - OlhoArena.Meia + 2) * 16, direita = (Palco.X + OlhoArena.Meia - 2) * 16;
		if (p.Center.X > direita)
			sentido = -1;
		else if (p.Center.X < esquerda)
			sentido = 1;
		p.controlLeft = sentido < 0;
		p.controlRight = sentido > 0;
		if (olho != null)
		{
			Mirar(olho.Center);
			p.controlUseItem = t % 2 == 0;
		}
	}
}

/// <summary>
/// The cheapest house a resident takes, as the guide's first stage says: closed, its walls behind, 10 by 6 blocks with
/// the frame, and inside one of each, light (a torch), table (the Work Bench), chair, door.
/// </summary>
public class Casa : Cena
{
	public Casa()
	{
		Foto = true;
		Duracao = 60;
	}

	public override void Montar(Player p)
	{
		Palco.Escolher();
		Palco.Limpar();
		int x0 = Palco.X - 5, x1 = Palco.X + 4, chao = Palco.Chao, piso = chao - 1, topo = piso - 5;
		for (int x = x0 + 1; x <= x1 - 1; x++)
			for (int y = topo + 1; y <= piso - 1; y++)
				Palco.Parede(x, y, WallID.Wood);
		for (int x = x0; x <= x1; x++)
		{
			Palco.Bloco(x, topo, TileID.WoodBlock);
			Palco.Bloco(x, piso, TileID.WoodBlock);
		}
		for (int y = topo; y <= piso; y++)
		{
			Palco.Bloco(x0, y, TileID.WoodBlock);
			if (y < piso - 3 || y == piso)
				Palco.Bloco(x1, y, TileID.WoodBlock);
		}
		Palco.Item(ItemID.WoodenDoor, x1, piso - 1);
		Palco.Item(ItemID.WorkBench, x0 + 2, piso - 1);
		Palco.Item(ItemID.WoodenChair, x0 + 4, piso - 1, -1);
		Palco.Bloco(x0 + 6, topo + 2, TileID.Torches);
		Esconder(p);
		Camera = Palco.Mundo(Palco.X, chao - 4);
		Recorte = Palco.Area(x0 - 2, topo - 2, x1 + 2, chao + 1);
	}
}

/// <summary>A furniture set, by the items' internal names: each piece of a house in one material.</summary>
public record Tema(string Bloco, string Parede, string Porta, string Mesa, string Cadeira, string Cama, string Estante, string Lustre, string Vela, string Plataforma)
{
	public static readonly Tema Madeira = new("Wood", "WoodWall", "WoodenDoor", "WoodenTable", "WoodenChair", "Bed", "Bookcase", "CopperChandelier", "Candle", "WoodPlatform");
	public static readonly Tema Arenito = new("SandstoneBrick", "SandstoneBrickWall", "SandstoneDoor", "SandstoneTable", "SandstoneChair", "SandstoneBed", "SandstoneBookcase", "SandstoneChandelier", "SandstoneCandle", "SandstonePlatform");
	/// <summary>The mushroom set's block has no item of its own here: its tile, by name.</summary>
	public static readonly Tema Cogumelo = new("tile:MushroomBlock", "MushroomWall", "MushroomDoor", "MushroomTable", "MushroomChair", "MushroomBed", "MushroomBookcase", "MushroomChandelier", "MushroomCandle", "MushroomPlatform");

	/// <summary>A set whose items all start with its name (BorealWood, BorealWoodWall, BorealWoodDoor…).</summary>
	public static Tema Prefixo(string p) => new(p, p + "Wall", p + "Door", p + "Table", p + "Chair", p + "Bed", p + "Bookcase", p + "Chandelier", p + "Candle", p + "Platform");
}

/// <summary>
/// A house to copy, in one furniture set: a bed, a table with a candle and its chair, a bookcase, a chandelier, a
/// window, a door, under a stepped roof of the same block. 16 by 9 with the frame.
/// </summary>
public class CasaTema : Cena
{
	private readonly Tema tema;

	public CasaTema(Tema tema)
	{
		this.tema = tema;
		Foto = true;
		Duracao = 60;
	}

	public override void Montar(Player p)
	{
		Palco.Escolher();
		Palco.Limpar();
		var t = tema;
		int x0 = Palco.X - 8, x1 = Palco.X + 7, chao = Palco.Chao, piso = chao - 1, topo = piso - 8;
		for (int x = x0 + 1; x <= x1 - 1; x++)
			for (int y = topo + 1; y <= piso - 1; y++)
				Palco.ParedeDe(t.Parede, x, y);
		// The window over the bed: glass in the wall.
		for (int x = x0 + 2; x <= x0 + 5; x++)
			for (int y = topo + 2; y <= topo + 3; y++)
			{
				var tile = Main.tile[x, y];
				tile.WallType = 0;
				Palco.Parede(x, y, WallID.Glass);
			}
		for (int x = x0; x <= x1; x++)
		{
			Palco.BlocoDe(t.Bloco, x, topo);
			Palco.BlocoDe(t.Bloco, x, piso);
		}
		for (int y = topo; y <= piso; y++)
		{
			if (y < piso - 3 || y == piso)
				Palco.BlocoDe(t.Bloco, x0, y);
			Palco.BlocoDe(t.Bloco, x1, y);
		}
		// The roof, a step in on each side per row.
		for (int r = 1; r <= 3; r++)
			for (int x = x0 + r * 2 - 1; x <= x1 - r * 2 + 1; x++)
				Palco.BlocoDe(t.Bloco, x, topo - r);
		Palco.Item(t.Porta, x0, piso - 1);
		Palco.Item(t.Cama, x0 + 2, piso - 1, 1);
		Palco.Item(t.Cadeira, x0 + 7, piso - 1, 1);
		Palco.Item(t.Mesa, x0 + 8, piso - 1);
		Palco.Item(t.Vela, x0 + 9, piso - 3);
		Palco.Item(t.Estante, x1 - 4, piso - 1);
		Palco.Item(t.Lustre, x0 + 8, topo + 3);
		Esconder(p);
		Camera = Palco.Mundo(Palco.X, chao - 6);
		Recorte = Palco.Area(x0 - 3, topo - 5, x1 + 3, chao + 1);
	}
}
