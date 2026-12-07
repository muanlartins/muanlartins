using Microsoft.Xna.Framework;
using Terraria;
using Terraria.ID;

namespace Diretor;

/// <summary>
/// A celestial pillar on the stage, its own enemies coming at the character (the scene sends them, a few at a time,
/// from the sides and the sky), the world tinted its colour as near any pillar. Its shield up, as the fight starts,
/// so each death sends its light to the pillar; the Vórtice's down instead, the character in a hole 2 blocks wide and
/// 4 deep right under it, shooting up, where its enemies can't reach (the page's tunnel, the wiki's strategy).
/// </summary>
public class ColunaLuta : Cena
{
	public static readonly int Sol = NPCID.LunarTowerSolar, Vortice = NPCID.LunarTowerVortex, Nebula = NPCID.LunarTowerNebula, Po = NPCID.LunarTowerStardust;
	private readonly int coluna;
	private int[] chao_, ceu;
	private int espera;

	public ColunaLuta(int coluna)
	{
		this.coluna = coluna;
		Inicio = 180;
		Duracao = 180 + 600;
	}

	private bool Tunel => coluna == Vortice;

	public override void Montar(Player p)
	{
		Palco.Escolher();
		Palco.Limpar();
		int x = Palco.X, chao = Palco.Chao;
		NPC.ShieldStrengthTowerSolar = coluna == Sol ? NPC.ShieldStrengthTowerMax : 0;
		NPC.ShieldStrengthTowerVortex = 0;
		NPC.ShieldStrengthTowerNebula = coluna == Nebula ? NPC.ShieldStrengthTowerMax : 0;
		NPC.ShieldStrengthTowerStardust = coluna == Po ? NPC.ShieldStrengthTowerMax : 0;
		// Who comes: walkers on the ground, the rest from the sky.
		(chao_, ceu) = coluna switch
		{
			_ when coluna == Sol => (new int[] { NPCID.SolarSolenian, NPCID.SolarSpearman, NPCID.SolarDrakomire, NPCID.SolarSroller }, new int[] { NPCID.SolarCorite, NPCID.SolarCrawltipedeHead }),
			_ when coluna == Vortice => (new int[] { NPCID.VortexSoldier, NPCID.VortexSoldier, NPCID.VortexHornetQueen }, new int[] { NPCID.VortexRifleman, NPCID.VortexHornet }),
			_ when coluna == Nebula => (new int[] { NPCID.NebulaBeast, NPCID.NebulaSoldier }, new int[] { NPCID.NebulaBrain, NPCID.NebulaHeadcrab }),
			_ => (new int[] { NPCID.StardustSoldier, NPCID.StardustSpiderBig }, new int[] { NPCID.StardustCellBig, NPCID.StardustJellyfishBig, NPCID.StardustWormHead }),
		};
		if (Tunel)
		{
			for (int i = x; i <= x + 1; i++)
				for (int j = chao; j <= chao + 3; j++)
					Palco.Esvaziar(i, j, WallID.Dirt);
			Palco.Moldar(x, chao, x + 1, chao + 3);
			Palco.Bloco(x, chao + 1, TileID.Torches);
			Vestir(p, new int[] { ItemID.ShroomiteHeadgear, ItemID.HuntressAltShirt, ItemID.HuntressAltPants }, new int[] { ItemID.FishronWings, ItemID.FrostsparkBoots }, ItemID.Xenopopper, ItemID.CrystalBullet);
			Luz(p);
			Levar(p, x + 1, chao + 4);
		}
		else
		{
			int arma = coluna == Sol ? ItemID.SnowmanCannon : ItemID.Xenopopper, municao = coluna == Sol ? ItemID.RocketI : ItemID.CrystalBullet;
			Vestir(p, new int[] { ItemID.ShroomiteHeadgear, ItemID.HuntressAltShirt, ItemID.HuntressAltPants }, new int[] { ItemID.FishronWings, ItemID.FrostsparkBoots }, arma, municao);
			Levar(p, x - 14, chao);
		}
		// Standing on the ground (the Vórtice's over the hole).
		NPC.NewNPC(NPC.GetBossSpawnSource(p.whoAmI), (x + 1) * 16, chao * 16, coluna);
		Camera = Palco.Mundo(x + 1, chao - 14);
		// The Vórtice's closer, to see the character in the hole.
		Recorte = Tunel ? Palco.Area(x - 24, chao - 26, x + 26, chao + 6) : Palco.Area(x - 39, chao - 36, x + 41, chao + 8);
		espera = 0;
	}

	public override void Passo(Player p, int t)
	{
		// Up to 8 at once, one every 40 ticks, from alternating sides, as the pillar's own spawns would keep coming.
		if (t % 40 != 0)
			return;
		int vivos = 0;
		foreach (var npc in Main.npc)
			if (npc.active && !npc.townNPC && npc.type != coluna && (System.Array.IndexOf(chao_, npc.type) >= 0 || System.Array.IndexOf(ceu, npc.type) >= 0))
				vivos++;
		if (vivos >= 8)
			return;
		int n = espera++;
		int lado = n % 2 == 0 ? -1 : 1;
		bool voa = n % 3 == 2;
		var lista = voa ? ceu : chao_;
		int tipo = lista[(n / 2) % lista.Length];
		int x = Palco.X + lado * (32 + n % 5), y = voa ? Palco.Chao - 24 - n % 6 : Palco.Chao;
		NPC.NewNPC(NPC.GetBossSpawnSource(p.whoAmI), x * 16, y * 16, tipo);
	}

	public override void Controlar(Player p, int t)
	{
		var pilar = Achar(coluna);
		if (Tunel)
		{
			// In the hole: shoot the pillar right above.
			Atirar(p, t, pilar);
			return;
		}
		Patrulhar(p, t, (Palco.X - 30) * 16, (Palco.X - 4) * 16);
		// The Sol's page says to keep to the ground (the centipede only charges at whoever's in the air).
		if (coluna != Sol)
			Pular(p, t, 120, 30, 40);
		var alvo = MaisPerto(p, chao_) ?? MaisPerto(p, ceu);
		if (alvo == null || Vector2.Distance(alvo.Center, p.Center) > 900)
			alvo = MaisPerto(p, ceu) ?? alvo;
		Atirar(p, t, alvo);
	}
}
