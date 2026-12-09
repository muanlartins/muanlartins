using Terraria;
using Terraria.DataStructures;
using Terraria.ModLoader;

namespace Diretor;

/// <summary>The director's character: nothing hurts it (a scene shows the boss, not a death), and a scene moves it.</summary>
public class Jogador : ModPlayer
{
	public override bool FreeDodge(Player.HurtInfo info) => true;

	public override bool PreKill(double damage, int hitDirection, bool pvp, ref bool playSound, ref bool genDust, ref PlayerDeathReason damageSource) => false;

	public override void PostUpdate() => Sistema.Cena?.Zona(Player);

	public override void SetControls()
	{
		if (Sistema.Cena == null)
			return;
		Player.controlLeft = Player.controlRight = Player.controlUp = Player.controlDown = false;
		Player.controlJump = Player.controlUseItem = Player.controlUseTile = false;
		Sistema.Cena.Controlar(Player, Sistema.T);
	}
}
