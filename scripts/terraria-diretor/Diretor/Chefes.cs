using Microsoft.Xna.Framework;
using Terraria;
using Terraria.ID;

namespace Diretor;

// The guide's bosses after the Eye, each in the arena its page builds, the character in the gear its page names for a
// ranged player (the server plays every class; one is enough to show the fight). Ten seconds of each.

/// <summary>The Devorador on the Corrupção's surface: a tall, narrow arena of many platform rows, as the page says.</summary>
public class DevoradorLuta : Cena
{
	private const int Meia = 13, Vao = 6, Fileiras = 6;

	public DevoradorLuta()
	{
		Inicio = 150;
		Duracao = 150 + 600;
	}

	public override void Montar(Player p)
	{
		Palco.Escolher();
		Palco.Terreno(Palco.X - 60, Palco.X + 60, Palco.Chao, TileID.CorruptGrass, TileID.Ebonstone);
		int x = Palco.X, chao = Palco.Chao;
		for (int r = 1; r <= Fileiras; r++)
		{
			int y = chao - Vao * r;
			Palco.Fileira(x - Meia, x + Meia, y, TileID.Platforms);
			Palco.Bloco(x - Meia + 1, y - 1, TileID.Torches);
			Palco.Bloco(x + Meia - 1, y - 1, TileID.Torches);
		}
		Vestir(p, new int[] { ItemID.PlatinumHelmet, ItemID.PlatinumChainmail, ItemID.PlatinumGreaves }, new int[] { ItemID.HermesBoots, ItemID.CloudinaBottle }, ItemID.DemonBow, ItemID.JestersArrow);
		Levar(p, x - 6, chao - Vao * 3);
		Camera = Palco.Mundo(x + 0.5f, chao - 20);
		Recorte = Palco.Area(x - 26, chao - 44, x + 26, chao + 6);
		NPC.SpawnOnPlayer(p.whoAmI, NPCID.EaterofWorldsHead);
	}

	public override void Zona(Player p)
	{
		p.ZoneCorrupt = true;
	}

	public override void Controlar(Player p, int t)
	{
		Patrulhar(p, t, (Palco.X - Meia + 2) * 16, (Palco.X + Meia - 1) * 16);
		Pular(p, t, 110, 14);
		Descer(p, t, 170, 80);
		Atirar(p, t, MaisPerto(p, NPCID.EaterofWorldsHead, NPCID.EaterofWorldsBody, NPCID.EaterofWorldsTail));
	}
}

/// <summary>The Cérebro in a round Carmim cave, lit all over, platform rows from side to side.</summary>
public class CerebroLuta : Cena
{
	private const int Rx = 27, Ry = 16;
	private int cx, cy;

	public CerebroLuta()
	{
		Inicio = 150;
		Duracao = 150 + 600;
	}

	public override void Montar(Player p)
	{
		Palco.Escolher();
		// Away from the stage, so its Carmim never reaches the scenes on the surface.
		cx = Palco.X - 300;
		cy = Palco.Superficie(cx) + 50;
		Palco.Encher(cx - Rx - 14, cy - Ry - 12, cx + Rx + 14, cy + Ry + 12, TileID.Crimstone);
		for (int x = cx - Rx; x <= cx + Rx; x++)
			for (int y = cy - Ry; y <= cy + Ry; y++)
			{
				float dx = (x - cx) / (float)Rx, dy = (y - cy) / (float)Ry;
				if (dx * dx + dy * dy <= 1f)
					Palco.Esvaziar(x, y, WallID.CrimstoneUnsafe);
			}
		foreach (int y in new[] { cy - 7, cy, cy + 7 })
			Palco.FileiraLivre(cx - Rx, cx + Rx, y);
		Palco.Moldar(cx - Rx - 14, cy - Ry - 12, cx + Rx + 14, cy + Ry + 12);
		// Lit all over: a torch on the wall every few blocks.
		for (int x = cx - Rx + 3; x <= cx + Rx - 3; x += 7)
			for (int y = cy - Ry + 3; y <= cy + Ry - 2; y += 5)
				if (!Main.tile[x, y].HasTile && Main.tile[x, y].WallType > 0)
					Palco.Bloco(x, y, TileID.Torches);
		Vestir(p, new int[] { ItemID.PlatinumHelmet, ItemID.PlatinumChainmail, ItemID.PlatinumGreaves }, new int[] { ItemID.HermesBoots, ItemID.CloudinaBottle }, ItemID.TendonBow, ItemID.JestersArrow);
		Luz(p);
		Levar(p, cx - 8, cy);
		Camera = Palco.Mundo(cx + 0.5f, cy);
		Recorte = Palco.Area(cx - Rx - 6, cy - Ry - 5, cx + Rx + 6, cy + Ry + 4);
		NPC.SpawnOnPlayer(p.whoAmI, NPCID.BrainofCthulhu);
	}

	public override void Zona(Player p)
	{
		p.ZoneCrimson = true;
		p.ZoneCorrupt = false;
	}

	public override void Controlar(Player p, int t)
	{
		Patrulhar(p, t, (cx - Rx + 6) * 16, (cx + Rx - 6) * 16);
		Pular(p, t, 120, 14, 40);
		Descer(p, t, 200, 140);
		Atirar(p, t, MaisPerto(p, NPCID.BrainofCthulhu, NPCID.Creeper));
	}
}

/// <summary>
/// At the Calabouço's door, two platform rows over it with room to the sides (the page's arena), built only where the
/// door has air, so the Calabouço stays as the world made it: the Esqueletron at night, or the Cultista (whose page
/// says the Esqueletron's arena serves).
/// </summary>
public class CalabocoLuta : Cena
{
	private readonly bool cultista;
	private int dx, chao;

	public CalabocoLuta(bool cultista)
	{
		this.cultista = cultista;
		Dia = cultista;
		Inicio = 150;
		Duracao = 150 + 600;
	}

	public override void Montar(Player p)
	{
		dx = Main.dungeonX;
		chao = Chao(dx, Main.dungeonY - 30);
		foreach (var npc in Main.npc)
			if (npc.active && npc.type == NPCID.OldMan)
				npc.active = false;
		Palco.FileiraLivre(dx - 32, dx + 32, chao - 9);
		Palco.FileiraLivre(dx - 32, dx + 32, chao - 17);
		for (int x = dx - 28; x <= dx + 28; x += 14)
		{
			if (!Main.tile[x, chao - 10].HasTile)
				Palco.Bloco(x, chao - 10, TileID.Torches);
			if (!Main.tile[x, chao - 18].HasTile)
				Palco.Bloco(x, chao - 18, TileID.Torches);
		}
		if (cultista)
		{
			Vestir(p, new int[] { ItemID.ShroomiteHeadgear, ItemID.ShroomiteBreastplate, ItemID.ShroomiteLeggings }, new int[] { ItemID.FishronWings, ItemID.FrostsparkBoots }, ItemID.ChainGun, ItemID.ChlorophyteBullet);
			Palco.Item(ItemID.HeartLantern, dx - 4, chao - 9 + 2);
		}
		else
			Vestir(p, new int[] { ItemID.FossilHelm, ItemID.FossilShirt, ItemID.FossilPants }, new int[] { ItemID.HermesBoots, ItemID.CloudinaBottle }, ItemID.Minishark, ItemID.MusketBall);
		Levar(p, dx - 12, chao);
		Camera = Palco.Mundo(dx + 0.5f, chao - 14);
		Recorte = Palco.Area(dx - 38, chao - 38, dx + 38, chao + 6);
		if (cultista)
			NPC.NewNPC(NPC.GetBossSpawnSource(p.whoAmI), dx * 16 + 8, (chao - 3) * 16, NPCID.CultistBoss);
		else
			// Where the Old Man stood, as the game turns him into it.
			NPC.NewNPC(NPC.GetBossSpawnSource(p.whoAmI), dx * 16 + 8, (chao - 3) * 16, NPCID.SkeletronHead);
	}

	/// <summary>The first solid block's row under (x, y).</summary>
	public static int Chao(int x, int y)
	{
		while (y < Main.maxTilesY - 10 && !(Main.tile[x, y].HasTile && Main.tileSolid[Main.tile[x, y].TileType] && !Main.tileSolidTop[Main.tile[x, y].TileType]))
			y++;
		return y;
	}

	public override void Controlar(Player p, int t)
	{
		Patrulhar(p, t, (dx - 28) * 16, (dx + 28) * 16);
		Pular(p, t, cultista ? 130 : 80, cultista ? 34 : 16);
		var alvo = cultista ? MaisPerto(p, NPCID.CultistBoss, NPCID.CultistBossClone) : Achar(NPCID.SkeletronHead) ?? MaisPerto(p, NPCID.SkeletronHand);
		Atirar(p, t, alvo);
	}
}

/// <summary>
/// The Parede de Carne on a bridge of Ash Blocks across the Submundo, with room over it: the character keeps ahead of
/// it, shooting back. The camera follows him, the wall on its left.
/// </summary>
public class ParedeLuta : Cena
{
	private int ponte;

	public ParedeLuta()
	{
		Inicio = 240;
		Duracao = 240 + 600;
	}

	public override void Montar(Player p)
	{
		ponte = Main.maxTilesY - 110;
		const int x0 = 120, x1 = 640;
		for (int x = x0; x <= x1; x++)
			for (int y = ponte - 34; y < ponte; y++)
				Palco.Esvaziar(x, y);
		Palco.Encher(x0, ponte, x1, ponte, TileID.Ash);
		Palco.Moldar(x0, ponte - 34, x1, ponte);
		Vestir(p, new int[] { ItemID.NecroHelmet, ItemID.NecroBreastplate, ItemID.NecroGreaves }, new int[] { ItemID.HermesBoots, ItemID.CloudinaBottle, ItemID.ObsidianSkull }, ItemID.PhoenixBlaster, ItemID.MeteorShot);
		Luz(p);
		Levar(p, 300, ponte);
		Main.wofNPCIndex = -1;
		// It comes from the world's nearer edge, about 75 blocks from the character (NPC.SpawnWOF).
		NPC.SpawnWOF(p.Center);
		Passo(p, 0);
	}

	public override void Passo(Player p, int t)
	{
		Camera = new Vector2(p.Center.X - 220, p.Center.Y - 90);
		Recorte = new Rectangle((int)Camera.Value.X - 640, (int)Camera.Value.Y - 360, 1280, 720);
	}

	public override void Controlar(Player p, int t)
	{
		var parede = Main.wofNPCIndex >= 0 ? Main.npc[Main.wofNPCIndex] : null;
		if (parede == null || !parede.active)
			return;
		float distancia = p.Center.X - parede.Center.X;
		p.controlRight = distancia < 560;
		Pular(p, t, 140, 12, 60);
		Atirar(p, t, MaisPerto(p, NPCID.WallofFleshEye) ?? parede);
	}
}

/// <summary>A mechanical boss at night in the Eye's arena, which the page says serves all three.</summary>
public class MecanicoLuta : Cena
{
	public static readonly int[] Destruidor = { NPCID.TheDestroyer };
	public static readonly int[] Gemeos = { NPCID.Retinazer, NPCID.Spazmatism };
	public static readonly int[] Alfa = { NPCID.SkeletronPrime };
	private readonly int[] chefes;

	public MecanicoLuta(int[] chefes)
	{
		this.chefes = chefes;
		Dia = false;
		Inicio = 150;
		Duracao = 150 + 600;
	}

	public override void Montar(Player p)
	{
		OlhoArena.Construir();
		if (chefes == Destruidor)
			Vestir(p, new int[] { ItemID.FrostHelmet, ItemID.FrostBreastplate, ItemID.FrostLeggings }, new int[] { ItemID.AngelWings, ItemID.HermesBoots }, ItemID.DaedalusStormbow, ItemID.HolyArrow);
		else
			Vestir(p, new int[] { ItemID.HallowedHelmet, ItemID.HallowedPlateMail, ItemID.HallowedGreaves }, new int[] { ItemID.AngelWings, ItemID.HermesBoots }, ItemID.Megashark, ItemID.CrystalBullet);
		Levar(p, Palco.X - 20, Palco.Chao);
		Camera = Palco.Mundo(Palco.X + 0.5f, Palco.Chao - 18);
		Recorte = Palco.Area(Palco.X - OlhoArena.Meia - 8, Palco.Chao - 40, Palco.X + OlhoArena.Meia + 8, Palco.Chao + 2);
		foreach (int chefe in chefes)
			NPC.SpawnOnPlayer(p.whoAmI, chefe);
	}

	public override void Controlar(Player p, int t)
	{
		Patrulhar(p, t, (Palco.X - OlhoArena.Meia + 2) * 16, (Palco.X + OlhoArena.Meia - 2) * 16);
		Pular(p, t, 150, 40, 50);
		Descer(p, t, 150, 120);
		NPC alvo;
		if (chefes == Destruidor)
			alvo = MaisPerto(p, NPCID.TheDestroyer, NPCID.TheDestroyerBody, NPCID.TheDestroyerTail);
		else if (chefes == Gemeos)
			alvo = MaisPerto(p, NPCID.Retinazer, NPCID.Spazmatism);
		else
			alvo = Achar(NPCID.SkeletronPrime);
		Atirar(p, t, alvo);
	}
}

/// <summary>
/// Plantera's arena in the Selva Subterrânea as its page builds it: no background walls, lit by Living Fire Blocks,
/// a deep hole under it for the spiky balls, platform rows to circle her, and a corridor with a bed to flee to.
/// </summary>
public class PlanteraCena : Cena
{
	private readonly bool luta;
	private int x, topo, chao;

	public PlanteraCena(bool luta)
	{
		this.luta = luta;
		Foto = !luta;
		Inicio = luta ? 150 : 0;
		Duracao = luta ? 150 + 600 : 60;
	}

	public override void Montar(Player p)
	{
		Palco.Escolher();
		// Away from the stage, as the Cérebro's cave is, deep enough to be the Selva Subterrânea.
		x = Palco.X + 300;
		topo = System.Math.Max(Palco.Superficie(x) + 90, (int)Main.worldSurface + 25);
		chao = topo + 23;
		int x0 = x - 44, x1 = x + 74, y0 = topo - 12, y1 = chao + 26;
		Palco.Encher(x0, y0, x1, y1, TileID.Mud);
		for (int i = x - 30; i <= x + 30; i++)
			for (int j = topo; j <= chao; j++)
				Palco.Esvaziar(i, j);
		// The hole under the middle, and the corridor out of the right side, four blocks tall, the bed at its end.
		for (int i = x - 10; i <= x + 10; i++)
			for (int j = chao + 1; j <= chao + 14; j++)
				Palco.Esvaziar(i, j);
		for (int i = x + 31; i <= x + 62; i++)
			for (int j = chao - 3; j <= chao; j++)
				Palco.Esvaziar(i, j);
		Palco.Gramar(x0, y0, x1, y1, TileID.Mud, TileID.JungleGrass);
		// Living Fire Blocks all round: the ceiling, the side walls, the floor and the corridor's ceiling.
		for (int i = x - 29; i <= x + 29; i += 3)
		{
			Palco.Encher(i, topo - 1, i, topo - 1, TileID.LivingFire);
			if (i < x - 11 || i > x + 11)
				Palco.Encher(i, chao + 1, i, chao + 1, TileID.LivingFire);
		}
		for (int j = topo + 1; j <= chao; j += 3)
		{
			Palco.Encher(x - 31, j, x - 31, j, TileID.LivingFire);
			if (j < chao - 4)
				Palco.Encher(x + 31, j, x + 31, j, TileID.LivingFire);
		}
		for (int i = x + 34; i <= x + 60; i += 4)
			Palco.Encher(i, chao - 4, i, chao - 4, TileID.LivingFire);
		foreach (int j in new[] { topo + 6, topo + 12, topo + 18 })
			Palco.Fileira(x - 29, x + 29, j, TileID.Platforms);
		Palco.Fileira(x - 10, x + 10, chao + 1, TileID.Platforms);
		Palco.Moldar(x0, y0, x1, y1);
		Palco.Item(ItemID.Bed, x + 58, chao, -1);
		Camera = Palco.Mundo(luta ? x + 0.5f : x + 15, topo + 16);
		Vestir(p, new int[] { ItemID.ChlorophyteHelmet, ItemID.ChlorophytePlateMail, ItemID.ChlorophyteGreaves }, new int[] { ItemID.AngelWings, ItemID.HermesBoots }, ItemID.Megashark, ItemID.CrystalBullet);
		Luz(p);
		Levar(p, x - 18, chao + 1);
		if (!luta)
		{
			Recorte = Palco.Area(x - 34, topo - 3, x + 64, chao + 15);
			return;
		}
		Recorte = Palco.Area(x - 34, topo - 3, x + 34, chao + 9);
		// Out of the mud by the arena's corner, as from a bulb nearby (she goes through blocks).
		NPC.NewNPC(NPC.GetBossSpawnSource(p.whoAmI), (x + 26) * 16, (topo - 4) * 16, NPCID.Plantera);
	}

	public override void Zona(Player p)
	{
		p.ZoneJungle = true;
	}

	public override void Controlar(Player p, int t)
	{
		if (!luta)
			return;
		Patrulhar(p, t, (x - 27) * 16, (x + 27) * 16);
		Pular(p, t, 130, 34, 30);
		Descer(p, t, 130, 100);
		Atirar(p, t, Achar(NPCID.Plantera));
	}
}

/// <summary>
/// The Golem in the Temple's altar room as the world made it (the bricks can't be broken before), a row of platforms
/// high up in it and torches on them. `golem-sala` is the room alone, to see it.
/// </summary>
public class GolemCena : Cena
{
	private readonly bool luta;
	private int ax, piso;

	public GolemCena(bool luta)
	{
		this.luta = luta;
		Foto = !luta;
		Inicio = luta ? 150 : 0;
		Duracao = luta ? 150 + 600 : 60;
	}

	public override void Montar(Player p)
	{
		var altar = Palco.Procurar(TileID.LihzahrdAltar);
		if (altar.X < 0)
			throw new System.Exception("no Lihzahrd Altar in this world");
		ax = altar.X + 1;
		piso = CalabocoLuta.Chao(ax, altar.Y);
		var sala = Sala(ax, piso - 3);
		// The room lit like a player would before the fight: a torch on its wall every few blocks.
		foreach (var t in sala)
			if (t.X % 7 == 0 && (piso - t.Y) % 6 == 3 && Main.tile[t.X, t.Y].WallType > 0 && !Main.tile[t.X, t.Y].HasTile)
				Palco.Bloco(t.X, t.Y, TileID.Torches);
		Camera = Palco.Mundo(ax + 0.5f, piso - 14);
		Recorte = Palco.Area(ax - 46, piso - 40, ax + 46, piso + 6);
		Mod.Logger.Info($"Diretor: altar room {sala.Count} tiles, x {Min(sala, true)}..{Max(sala, true)}, y {Min(sala, false)}..{Max(sala, false)}, floor {piso}, altar x {ax}");
		if (!luta)
		{
			Levar(p, ax - 12, piso);
			Luz(p);
			return;
		}
		// The row of platforms as high as the room allows, up to 25 blocks, where the room is open.
		int altura = 25;
		while (altura > 8 && !sala.Contains(new Point(ax - 6, piso - altura)))
			altura--;
		foreach (var t in sala)
			if (t.Y == piso - altura && !Main.tile[t.X, t.Y].HasTile)
				WorldGen.PlaceTile(t.X, t.Y, TileID.Platforms, true, true);
		Vestir(p, new int[] { ItemID.ShroomiteHeadgear, ItemID.ShroomiteBreastplate, ItemID.ShroomiteLeggings }, new int[] { ItemID.FishronWings, ItemID.FrostsparkBoots }, ItemID.VenusMagnum, ItemID.ChlorophyteBullet);
		Luz(p);
		Levar(p, ax - 14, piso);
		// The altar's own: the Golem rises at the altar near the character (NPC.SpawnOnPlayer looks for it).
		NPC.SpawnOnPlayer(p.whoAmI, NPCID.Golem);
	}

	private static Terraria.ModLoader.Mod Mod => Terraria.ModLoader.ModContent.GetInstance<Diretor>();

	private static int Min(System.Collections.Generic.HashSet<Point> s, bool x) { int m = int.MaxValue; foreach (var t in s) m = System.Math.Min(m, x ? t.X : t.Y); return m; }

	private static int Max(System.Collections.Generic.HashSet<Point> s, bool x) { int m = int.MinValue; foreach (var t in s) m = System.Math.Max(m, x ? t.X : t.Y); return m; }

	/// <summary>The altar room's open tiles: everything reachable from (x, y) without crossing a solid block, within 50 blocks.</summary>
	private static System.Collections.Generic.HashSet<Point> Sala(int x, int y)
	{
		var sala = new System.Collections.Generic.HashSet<Point>();
		var fila = new System.Collections.Generic.Queue<Point>();
		fila.Enqueue(new Point(x, y));
		while (fila.Count > 0 && sala.Count < 6000)
		{
			var t = fila.Dequeue();
			if (System.Math.Abs(t.X - x) > 50 || System.Math.Abs(t.Y - y) > 50 || sala.Contains(t))
				continue;
			var tile = Main.tile[t.X, t.Y];
			if (tile.HasTile && Main.tileSolid[tile.TileType] && !Main.tileSolidTop[tile.TileType])
				continue;
			sala.Add(t);
			fila.Enqueue(new Point(t.X + 1, t.Y));
			fila.Enqueue(new Point(t.X - 1, t.Y));
			fila.Enqueue(new Point(t.X, t.Y + 1));
			fila.Enqueue(new Point(t.X, t.Y - 1));
		}
		return sala;
	}

	public override void Zona(Player p)
	{
		p.ZoneLihzhardTemple = true;
		p.ZoneJungle = true;
	}

	public override void Controlar(Player p, int t)
	{
		if (!luta)
			return;
		Patrulhar(p, t, (ax - 30) * 16, (ax + 30) * 16);
		Pular(p, t, 140, 40, 40);
		Descer(p, t, 140, 120);
		Atirar(p, t, Achar(NPCID.GolemHead) ?? Achar(NPCID.GolemHeadFree) ?? Achar(NPCID.Golem));
	}
}

/// <summary>The Senhor da Lua over a long bridge of platforms in the sky; the camera follows the character.</summary>
public class LuaLuta : Cena
{
	private int ponte;

	public LuaLuta()
	{
		Dia = false;
		Luar = false;
		Inicio = 360;
		Duracao = 360 + 600;
	}

	public override void Montar(Player p)
	{
		Palco.Escolher();
		Palco.Limpar();
		ponte = Palco.Chao - 40;
		Palco.FileiraLivre(Palco.X - 150, Palco.X + 150, ponte);
		Vestir(p, new int[] { ItemID.ShroomiteHeadgear, ItemID.ShroomiteBreastplate, ItemID.ShroomiteLeggings }, new int[] { ItemID.WingsVortex, ItemID.FrostsparkBoots }, ItemID.VortexBeater, ItemID.ChlorophyteBullet);
		Levar(p, Palco.X, ponte);
		NPC.SpawnOnPlayer(p.whoAmI, NPCID.MoonLordCore);
		Passo(p, 0);
	}

	public override void Passo(Player p, int t)
	{
		Camera = new Vector2(p.Center.X, p.Center.Y - 230);
		Recorte = new Rectangle((int)Camera.Value.X - 640, (int)Camera.Value.Y - 360, 1280, 720);
	}

	public override void Controlar(Player p, int t)
	{
		Patrulhar(p, t, (Palco.X - 50) * 16, (Palco.X + 50) * 16);
		Pular(p, t, 160, 50, 60);
		Atirar(p, t, MaisPerto(p, NPCID.MoonLordHead, NPCID.MoonLordHand) ?? Achar(NPCID.MoonLordCore));
	}
}
