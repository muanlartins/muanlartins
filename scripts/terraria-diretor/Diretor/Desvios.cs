using Microsoft.Xna.Framework;
using Terraria;
using Terraria.ID;

namespace Diretor;

// The detours' bosses (the trail's "No caminho, se der"), each where its page says to fight it, the character in the
// ranged gear of that stage. Ten seconds of each, as the trail's bosses.

/// <summary>The Geleia Rei under one or two long rows of platforms over the ground: she stays below, he shoots down.</summary>
public class GeleiaReiLuta : Cena
{
	private const int Meia = 40;

	public GeleiaReiLuta()
	{
		Inicio = 150;
		Duracao = 150 + 600;
	}

	public override void Montar(Player p)
	{
		Palco.Escolher();
		Palco.Limpar();
		int x = Palco.X, chao = Palco.Chao;
		foreach (int y in new[] { chao - 8, chao - 16 })
		{
			Palco.Fileira(x - Meia, x + Meia, y, TileID.Platforms);
			for (int tx = x - Meia + 5; tx <= x + Meia - 5; tx += 15)
				Palco.Bloco(tx, y - 1, TileID.Torches);
		}
		Vestir(p, new int[] { ItemID.GoldHelmet, ItemID.GoldChainmail, ItemID.GoldGreaves }, new int[] { ItemID.HermesBoots, ItemID.CloudinaBottle }, ItemID.GoldBow, ItemID.FlamingArrow);
		Levar(p, x - 10, chao - 8);
		Camera = Palco.Mundo(x + 0.5f, chao - 12);
		Recorte = Palco.Area(x - 44, chao - 32, x + 44, chao + 4);
		NPC.NewNPC(NPC.GetBossSpawnSource(p.whoAmI), (x + 14) * 16, chao * 16, NPCID.KingSlime);
	}

	public override void Controlar(Player p, int t)
	{
		Patrulhar(p, t, (Palco.X - Meia + 4) * 16, (Palco.X + Meia - 4) * 16);
		Atirar(p, t, Achar(NPCID.KingSlime) ?? MaisPerto(p, NPCID.BlueSlime));
	}
}

/// <summary>The Abelha Rainha in her own hive, deep in the Selva: honey at the bottom, platforms across it.</summary>
public class AbelhaLuta : Cena
{
	// Wide: her charges carry her far past the character, and she should stay in the lit hive.
	private const int Rx = 72, Ry = 22;
	private int cx, cy;

	public AbelhaLuta()
	{
		Inicio = 150;
		Duracao = 150 + 600;
	}

	public override void Montar(Player p)
	{
		Palco.Escolher();
		// Away from the stage and from the other caves (the Cérebro's at -300, Plantera's at +300).
		cx = Palco.X - 600;
		cy = System.Math.Max(Palco.Superficie(cx) + 70, (int)Main.worldSurface + 30);
		Palco.Encher(cx - Rx - 16, cy - Ry - 14, cx + Rx + 16, cy + Ry + 14, TileID.Mud);
		for (int x = cx - Rx - 3; x <= cx + Rx + 3; x++)
			for (int y = cy - Ry - 3; y <= cy + Ry + 3; y++)
			{
				float dx = (x - cx) / (float)(Rx + 3), dy = (y - cy) / (float)(Ry + 3);
				if (dx * dx + dy * dy <= 1f)
					Palco.Encher(x, y, x, y, TileID.Hive);
			}
		for (int x = cx - Rx; x <= cx + Rx; x++)
			for (int y = cy - Ry; y <= cy + Ry; y++)
			{
				float dx = (x - cx) / (float)Rx, dy = (y - cy) / (float)Ry;
				if (dx * dx + dy * dy > 1f)
					continue;
				Palco.Esvaziar(x, y, WallID.HiveUnsafe);
				// The honey pooled at the bottom.
				if (y >= cy + Ry - 4)
				{
					var tile = Main.tile[x, y];
					tile.LiquidType = LiquidID.Honey;
					tile.LiquidAmount = 255;
				}
			}
		Palco.Gramar(cx - Rx - 16, cy - Ry - 14, cx + Rx + 16, cy + Ry + 14, TileID.Mud, TileID.JungleGrass);
		foreach (int y in new[] { cy - 6, cy + 4 })
			Palco.FileiraLivre(cx - Rx, cx + Rx, y);
		Palco.Moldar(cx - Rx - 16, cy - Ry - 14, cx + Rx + 16, cy + Ry + 14);
		for (int x = cx - Rx + 4; x <= cx + Rx - 4; x += 7)
			for (int y = cy - Ry + 3; y <= cy + 10; y += 5)
				if (!Main.tile[x, y].HasTile && Main.tile[x, y].WallType > 0)
					Palco.Bloco(x, y, TileID.Torches);
		Vestir(p, new int[] { ItemID.FossilHelm, ItemID.FossilShirt, ItemID.FossilPants }, new int[] { ItemID.HermesBoots, ItemID.CloudinaBottle }, ItemID.Minishark, ItemID.MusketBall);
		Luz(p);
		Levar(p, cx - 10, cy + 4);
		NPC.NewNPC(NPC.GetBossSpawnSource(p.whoAmI), (cx + 14) * 16, (cy - 6) * 16, NPCID.QueenBee);
		Camera = null;
		Passo(p, 0);
	}

	public override void Passo(Player p, int t)
	{
		Seguir(p, Achar(NPCID.QueenBee));
	}

	public override void Zona(Player p)
	{
		p.ZoneJungle = true;
	}

	public override void Controlar(Player p, int t)
	{
		Patrulhar(p, t, (cx - 20) * 16, (cx + 20) * 16);
		Pular(p, t, 140, 16, 50);
		Atirar(p, t, Achar(NPCID.QueenBee) ?? MaisPerto(p, NPCID.Bee, NPCID.BeeSmall));
	}
}

/// <summary>The Cervoclope on the Neve's surface, the character keeping near him and never above.</summary>
public class CervoclopeLuta : Cena
{
	public CervoclopeLuta()
	{
		Inicio = 180;
		Duracao = 180 + 600;
	}

	public override void Montar(Player p)
	{
		Palco.Escolher();
		Palco.Terreno(Palco.X - 60, Palco.X + 60, Palco.Chao, TileID.SnowBlock, TileID.IceBlock, TileID.SnowBlock);
		int x = Palco.X, chao = Palco.Chao;
		Vestir(p, new int[] { ItemID.FossilHelm, ItemID.FossilShirt, ItemID.FossilPants }, new int[] { ItemID.HermesBoots, ItemID.CloudinaBottle }, ItemID.Minishark, ItemID.MusketBall);
		Levar(p, x - 12, chao);
		Camera = Palco.Mundo(x + 0.5f, chao - 12);
		Recorte = Palco.Area(x - 40, chao - 30, x + 40, chao + 5);
		NPC.NewNPC(NPC.GetBossSpawnSource(p.whoAmI), (x + 16) * 16, chao * 16, NPCID.Deerclops);
	}

	public override void Zona(Player p)
	{
		p.ZoneSnow = true;
	}

	public override void Controlar(Player p, int t)
	{
		Patrulhar(p, t, (Palco.X - 30) * 16, (Palco.X + 30) * 16);
		Pular(p, t, 100, 12, 30);
		Atirar(p, t, Achar(NPCID.Deerclops));
	}
}

/// <summary>The Geleia Rainha by day in the Sagrado, under a high bridge of platforms the drops fall through.</summary>
public class GeleiaRainhaLuta : Cena
{
	private const int Meia = 42;

	public GeleiaRainhaLuta()
	{
		Inicio = 150;
		Duracao = 150 + 600;
	}

	public override void Montar(Player p)
	{
		Palco.Escolher();
		Palco.Terreno(Palco.X - 60, Palco.X + 60, Palco.Chao, TileID.HallowedGrass, TileID.Pearlstone);
		int x = Palco.X, chao = Palco.Chao;
		Palco.Fileira(x - Meia, x + Meia, chao - 14, TileID.Platforms);
		Vestir(p, new int[] { ItemID.AdamantiteHelmet, ItemID.AdamantiteBreastplate, ItemID.AdamantiteLeggings }, new int[] { ItemID.AngelWings, ItemID.HermesBoots }, ItemID.ClockworkAssaultRifle, ItemID.CrystalBullet);
		Levar(p, x - 12, chao - 14);
		Camera = Palco.Mundo(x + 0.5f, chao - 16);
		Recorte = Palco.Area(x - 46, chao - 38, x + 46, chao + 4);
		NPC.NewNPC(NPC.GetBossSpawnSource(p.whoAmI), (x + 16) * 16, chao * 16, NPCID.QueenSlimeBoss);
	}

	public override void Zona(Player p)
	{
		p.ZoneHallow = true;
	}

	public override void Controlar(Player p, int t)
	{
		Patrulhar(p, t, (Palco.X - Meia + 4) * 16, (Palco.X + Meia - 4) * 16);
		Pular(p, t, 150, 26, 70);
		Atirar(p, t, Achar(NPCID.QueenSlimeBoss) ?? MaisPerto(p, NPCID.QueenSlimeMinionBlue, NPCID.QueenSlimeMinionPink, NPCID.QueenSlimeMinionPurple));
	}
}

/// <summary>The Duque over the surface ocean, on a platform across the water closed at its ends; the camera follows.</summary>
public class DuqueLuta : Cena
{
	private int x0, x1, ponte;

	public DuqueLuta()
	{
		Inicio = 150;
		Duracao = 150 + 600;
	}

	public override void Montar(Player p)
	{
		// The ocean on the world's left edge: its water's top at the column 140 blocks in.
		int x = 140, agua = 40;
		while (agua < Main.maxTilesY - 200 && Main.tile[x, agua].LiquidAmount == 0 && !Main.tile[x, agua].HasTile)
			agua++;
		ponte = agua - 4;
		x0 = 60;
		x1 = 260;
		for (int i = x0; i <= x1; i++)
			for (int j = ponte - 30; j < ponte; j++)
				if (Main.tile[i, j].LiquidAmount == 0)
					Palco.Esvaziar(i, j);
		Palco.Fileira(x0, x1, ponte, TileID.Platforms);
		// Its ends closed, so nobody walks off it by mistake.
		Palco.Encher(x0 - 1, ponte - 4, x0 - 1, ponte, TileID.WoodBlock);
		Palco.Encher(x1 + 1, ponte - 4, x1 + 1, ponte, TileID.WoodBlock);
		Palco.Moldar(x0 - 2, ponte - 30, x1 + 2, ponte);
		Vestir(p, new int[] { ItemID.ShroomiteHeadgear, ItemID.ShroomiteBreastplate, ItemID.ShroomiteLeggings }, new int[] { ItemID.BetsyWings, ItemID.FrostsparkBoots }, ItemID.VenusMagnum, ItemID.ChlorophyteBullet);
		Levar(p, (x0 + x1) / 2, ponte);
		NPC.NewNPC(NPC.GetBossSpawnSource(p.whoAmI), ((x0 + x1) / 2 + 30) * 16, (ponte - 20) * 16, NPCID.DukeFishron);
		Passo(p, 0);
	}

	public override void Zona(Player p)
	{
		p.ZoneBeach = true;
	}

	public override void Passo(Player p, int t)
	{
		Camera = new Vector2(p.Center.X, p.Center.Y - 120);
		Recorte = new Rectangle((int)Camera.Value.X - 640, (int)Camera.Value.Y - 360, 1280, 720);
	}

	public override void Controlar(Player p, int t)
	{
		Patrulhar(p, t, (x0 + 10) * 16, (x1 - 10) * 16);
		Pular(p, t, 90, 20, 20);
		Atirar(p, t, Achar(NPCID.DukeFishron) ?? MaisPerto(p, NPCID.Sharkron, NPCID.Sharkron2, NPCID.DetonatingBubble));
	}
}

/// <summary>The Imperatriz at night in the Sagrado, over the arena's rows of platforms.</summary>
public class ImperatrizLuta : Cena
{
	public ImperatrizLuta()
	{
		Dia = false;
		Luar = false;
		Inicio = 150;
		Duracao = 150 + 600;
	}

	public override void Montar(Player p)
	{
		Palco.Escolher();
		Palco.Terreno(Palco.X - 60, Palco.X + 60, Palco.Chao, TileID.HallowedGrass, TileID.Pearlstone);
		int x = Palco.X, chao = Palco.Chao;
		for (int r = 1; r <= 4; r++)
			Palco.Fileira(x - 40, x + 40, chao - 8 * r, TileID.Platforms);
		Vestir(p, new int[] { ItemID.ShroomiteHeadgear, ItemID.ShroomiteBreastplate, ItemID.ShroomiteLeggings }, new int[] { ItemID.BetsyWings, ItemID.FrostsparkBoots }, ItemID.VenusMagnum, ItemID.ChlorophyteBullet);
		Levar(p, x - 14, chao - 8);
		NPC.NewNPC(NPC.GetBossSpawnSource(p.whoAmI), (x + 10) * 16, (chao - 30) * 16, NPCID.HallowBoss);
		Camera = null;
		Passo(p, 0);
	}

	public override void Passo(Player p, int t)
	{
		Seguir(p, Achar(NPCID.HallowBoss), 60);
	}

	public override void Zona(Player p)
	{
		p.ZoneHallow = true;
	}

	public override void Controlar(Player p, int t)
	{
		Patrulhar(p, t, (Palco.X - 36) * 16, (Palco.X + 36) * 16);
		// From one row of platforms to the next, never far above them.
		if (p.Center.Y > (Palco.Chao - 26) * 16)
			Pular(p, t, 120, 14, 20);
		Descer(p, t, 120, 90);
		Atirar(p, t, Achar(NPCID.HallowBoss));
	}
}
