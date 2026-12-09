using System;
using System.IO;
using Microsoft.Xna.Framework;
using MonoMod.Cil;
using Terraria;
using Terraria.Enums;
using Terraria.ID;
using Terraria.IO;
using Terraria.ModLoader;

namespace Diretor;

/// <summary>
/// The director's loop: it waits in the world for a scene's name in diretor/comando.txt (in the save folder), builds
/// the scene, plays it tick by tick and has the recorder keep what the game draws, then writes diretor/estado.txt.
/// The game keeps running behind other windows (the focus check is patched), so filming never takes the keyboard.
/// </summary>
public class Sistema : ModSystem
{
	public static Cena Cena;
	public static int T;
	public static string Pasta => Path.Combine(Main.SavePath, "diretor");
	private int espera;

	public override void Load()
	{
		if (Main.dedServ)
			return;
		IL_Main.DoUpdate += ForcaFoco;
		On_Main.DoDraw += (orig, self, gameTime) =>
		{
			orig(self, gameTime);
			Gravador.Quadro();
		};
	}

	/// <summary>Singleplayer pauses without focus (Main.DoUpdate: hasFocus = IsActive): here it never loses it.</summary>
	private static void ForcaFoco(ILContext il)
	{
		var c = new ILCursor(il);
		if (!c.TryGotoNext(MoveType.After, i => i.MatchCallOrCallvirt<Game>("get_IsActive"), i => i.MatchStsfld<Main>("hasFocus")))
			throw new Exception("Diretor: Main.hasFocus = IsActive not found");
		c.Index--;
		c.EmitDelegate<Func<bool, bool>>(_ => true);
	}

	/// <summary>The director's character, made once in this save folder for -skipselect to find.</summary>
	public override void PostSetupContent()
	{
		if (Main.dedServ)
			return;
		Directory.CreateDirectory(Pasta);
		Directory.CreateDirectory(Main.PlayerPath);
		string path = Path.Combine(Main.PlayerPath, "Diretor.plr");
		if (File.Exists(path))
			return;
		var player = new Player { name = "Diretor" };
		Player.SavePlayer(new PlayerFileData(path, false) { Name = "Diretor", Player = player, Metadata = FileMetadata.FromCurrentSettings(FileType.Player) }, true);
	}

	public override void OnWorldLoad()
	{
		Main.hideUI = true;
		Main.FrameSkipMode = FrameSkipMode.Off;
		Main.GameZoomTarget = 1f;
		Estado("no mundo");
	}

	public override void PostUpdateEverything()
	{
		if (Main.gameMenu)
			return;
		Main.raining = false;
		Main.bloodMoon = false;
		Main.eclipse = false;
		if (Cena != null)
		{
			Main.dayTime = Cena.Dia;
			Main.time = Cena.Dia ? 27000 : 16200;
			Main.moonPhase = 0;
			Gravador.NovoTick();
			try
			{
				Cena.Passo(Main.LocalPlayer, T);
			}
			catch (Exception e)
			{
				Mod.Logger.Error(e);
				Estado("erro " + Cena.Nome + ": " + e.Message);
				Gravador.Cancelar();
				Cena.Desmontar();
				Cena = null;
				return;
			}
			if (Cena.Foto && T == Cena.Duracao)
				Gravador.PedirFoto(Path.Combine(Pasta, Cena.Nome + ".rgba"), Cena.Recorte, Cena.Nome);
			else if (!Cena.Foto && T == Cena.Inicio)
				Gravador.Comecar(Path.Combine(Pasta, Cena.Nome + ".raw"), Cena.Recorte, Cena.Nome);
			else if (!Cena.Foto && T == Cena.Duracao)
				Gravador.Parar();
			// The scene holds a few ticks past its end: the photo is taken at the next draw, with the scene's camera.
			if (T >= Cena.Duracao + 3)
			{
				Cena.Desmontar();
				Cena = null;
				Esvaziar();
				return;
			}
			T++;
			return;
		}
		if (++espera % 30 != 0)
			return;
		string comando = Path.Combine(Pasta, "comando.txt");
		if (!File.Exists(comando))
			return;
		string nome = File.ReadAllText(comando).Trim();
		File.Delete(comando);
		if (nome == "sair")
		{
			Estado("saindo");
			Environment.Exit(0);
		}
		Comecar(nome);
	}

	private void Comecar(string nome)
	{
		var cena = Cenas.Criar(nome);
		if (cena == null)
		{
			Estado("erro cena desconhecida: " + nome);
			return;
		}
		Estado("filmando " + nome);
		Esvaziar();
		cena.Nome = nome;
		// The time is the scene's before anything is built: a boss summoned in daylight leaves at once.
		Main.dayTime = cena.Dia;
		Main.time = cena.Dia ? 27000 : 16200;
		Main.moonPhase = 0;
		cena.Montar(Main.LocalPlayer);
		Cena = cena;
		T = 0;
	}

	/// <summary>No boss, enemy, shot or drop left over from a scene (a boss left alone keeps fighting).</summary>
	private static void Esvaziar()
	{
		foreach (var npc in Main.npc)
			if (npc.active && !npc.townNPC)
				npc.active = false;
		foreach (var proj in Main.projectile)
			proj.active = false;
		foreach (var item in Main.item)
			item.active = false;
		Main.wofNPCIndex = -1;
	}

	public override void ModifyScreenPosition()
	{
		if (Cena?.Camera is Vector2 centro)
			Main.screenPosition = (centro - new Vector2(Main.screenWidth, Main.screenHeight) / 2f).Floor();
	}

	/// <summary>A scene at night is lit as a bright moon would: the fight reads, and it's still night.</summary>
	public override void ModifySunLightColor(ref Color tileColor, ref Color backgroundColor)
	{
		if (Cena != null && !Cena.Dia && Cena.Luar)
		{
			tileColor = new Color(205, 215, 255);
			backgroundColor = new Color(90, 105, 160);
		}
	}

	public static void Estado(string texto)
	{
		Directory.CreateDirectory(Pasta);
		File.WriteAllText(Path.Combine(Pasta, "estado.txt"), texto + "\n");
	}
}

/// <summary>No enemy spawns by itself while filming: what's on screen is the scene's.</summary>
public class SemInimigos : GlobalNPC
{
	public override void EditSpawnRate(Player player, ref int spawnRate, ref int maxSpawns)
	{
		maxSpawns = 0;
	}
}
