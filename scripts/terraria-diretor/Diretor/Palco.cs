using Microsoft.Xna.Framework;
using Terraria;
using Terraria.ID;
using Terraria.ModLoader;
using Terraria.ObjectData;

namespace Diretor;

/// <summary>
/// Where the scenes are built: a flat stretch of surface right of the world's spawn, cleared and levelled once, and the
/// pieces a scene puts on it, placed the way a player would (furniture from its item, so its tile and style are the
/// game's own).
/// </summary>
public static class Palco
{
	/// <summary>The stage's middle column and its ground's top row, in tiles.</summary>
	public static int X, Chao;

	private static Mod Mod => ModContent.GetInstance<Diretor>();

	public static void Escolher()
	{
		if (X != 0)
			return;
		X = Main.spawnTileX + 100;
		Chao = Superficie(X);
		Terreno(X - 60, X + 60, Chao);
	}

	public static int Superficie(int x)
	{
		for (int y = 40; y < Main.maxTilesY - 200; y++)
		{
			var tile = Main.tile[x, y];
			if (tile.HasTile && Main.tileSolid[tile.TileType] && !Main.tileSolidTop[tile.TileType])
				return y;
		}
		return (int)Main.worldSurface;
	}

	/// <summary>
	/// Everything between x0 and x1 cleared up to the sky, and the ground under `chao` made flat: `grama` on two rows of
	/// `meio` (dirt, or the biome's own: snow, sand), then `fundo` (dirt, or a biome's stone, whose blocks make the
	/// biome) 80 blocks down, so nothing a scene built under the stage lingers into the next (a cave's blocks would
	/// change the biome, and its background).
	/// </summary>
	public static void Terreno(int x0, int x1, int chao, int grama = TileID.Grass, int fundo = TileID.Dirt, int meio = TileID.Dirt)
	{
		for (int x = x0; x <= x1; x++)
			for (int y = chao - 80; y <= chao + 80; y++)
			{
				var tile = Main.tile[x, y];
				tile.ClearEverything();
				if (y >= chao)
				{
					tile.HasTile = true;
					tile.TileType = (ushort)(y == chao ? grama : y <= chao + 2 ? meio : fundo);
				}
			}
		WorldGen.RangeFrame(x0 - 2, chao - 82, x1 + 2, chao + 82);
	}

	/// <summary>A rectangle filled with one block, whatever was there gone.</summary>
	public static void Encher(int x0, int y0, int x1, int y1, int tipo)
	{
		for (int x = x0; x <= x1; x++)
			for (int y = y0; y <= y1; y++)
			{
				var tile = Main.tile[x, y];
				tile.ClearEverything();
				tile.HasTile = true;
				tile.TileType = (ushort)tipo;
			}
	}

	/// <summary>A tile emptied (block, wall, liquid), its wall `parede` when one is given.</summary>
	public static void Esvaziar(int x, int y, int parede = 0)
	{
		var tile = Main.tile[x, y];
		tile.ClearEverything();
		if (parede > 0)
			tile.WallType = (ushort)parede;
	}

	/// <summary>Every block of type `de` touching air in the rectangle turned into `para` (mud into jungle grass).</summary>
	public static void Gramar(int x0, int y0, int x1, int y1, int de, int para)
	{
		for (int x = x0; x <= x1; x++)
			for (int y = y0; y <= y1; y++)
			{
				var tile = Main.tile[x, y];
				if (!tile.HasTile || tile.TileType != de)
					continue;
				if (!Main.tile[x - 1, y].HasTile || !Main.tile[x + 1, y].HasTile || !Main.tile[x, y - 1].HasTile || !Main.tile[x, y + 1].HasTile)
					tile.TileType = (ushort)para;
			}
	}

	public static void Moldar(int x0, int y0, int x1, int y1) => WorldGen.RangeFrame(x0 - 2, y0 - 2, x1 + 2, y1 + 2);

	/// <summary>A row of platforms only where there's room, never over a block (a structure of the world stays whole).</summary>
	public static void FileiraLivre(int x0, int x1, int y, int tipo = TileID.Platforms)
	{
		for (int x = x0; x <= x1; x++)
			if (!Main.tile[x, y].HasTile)
				WorldGen.PlaceTile(x, y, tipo, true, true);
	}

	/// <summary>The first tile of a type in the world (the Temple's altar), scanning column by column; none: (-1, -1).</summary>
	public static Point Procurar(int tipo)
	{
		for (int x = 50; x < Main.maxTilesX - 50; x++)
			for (int y = 50; y < Main.maxTilesY - 50; y++)
			{
				var tile = Main.tile[x, y];
				if (tile.HasTile && tile.TileType == tipo)
					return new Point(x, y);
			}
		return new Point(-1, -1);
	}

	/// <summary>Whatever was built on the stage, gone, the ground made again.</summary>
	public static void Limpar() => Terreno(X - 60, X + 60, Chao);

	public static void Bloco(int x, int y, int tipo) => WorldGen.PlaceTile(x, y, tipo, true, true);

	public static void Parede(int x, int y, int tipo) => WorldGen.PlaceWall(x, y, tipo, true);

	public static void Fileira(int x0, int x1, int y, int tipo, int estilo = 0)
	{
		for (int x = x0; x <= x1; x++)
			WorldGen.PlaceTile(x, y, tipo, true, true, -1, estilo);
	}

	/// <summary>An item's tile, its left column at x and its bottom row at y, facing `direcao` (-1 left, 1 right).</summary>
	public static bool Item(int item, int x, int y, int direcao = -1)
	{
		var it = new Item(item);
		int tipo = it.createTile, estilo = it.placeStyle;
		if (tipo < 0)
		{
			Mod.Logger.Warn($"Diretor: item {item} places no tile");
			return false;
		}
		var dados = TileObjectData.GetTileData(tipo, estilo);
		bool feito;
		if (dados == null)
			feito = WorldGen.PlaceTile(x, y, tipo, true, false, -1, estilo);
		else
			feito = WorldGen.PlaceObject(x + dados.Origin.X, y - (dados.Height - 1) + dados.Origin.Y, tipo, true, estilo, 0, -1, direcao);
		if (!feito)
			Mod.Logger.Warn($"Diretor: item {item} (tile {tipo}, style {estilo}) not placed at {x},{y}");
		return feito;
	}

	/// <summary>An item by its internal name (ItemID's), so a furniture set is its prefix: "BorealWood" + "Door".</summary>
	public static int Id(string nome) => ItemID.Search.TryGetId(nome, out int id) ? id : throw new System.Exception("Diretor: no item " + nome);

	/// <summary>The block or wall an item places, at x, y.</summary>
	public static void BlocoDe(string item, int x, int y) => Bloco(x, y, item.StartsWith("tile:") ? (TileID.Search.TryGetId(item[5..], out int tile) ? tile : throw new System.Exception("Diretor: no tile " + item)) : new Item(Id(item)).createTile);

	public static void ParedeDe(string item, int x, int y) => Parede(x, y, new Item(Id(item)).createWall);

	public static bool Item(string item, int x, int y, int direcao = -1) => Item(Id(item), x, y, direcao);

	public static Vector2 Mundo(float x, float y) => new(x * 16f, y * 16f);

	public static Rectangle Area(int x0, int y0, int x1, int y1) => new(x0 * 16, y0 * 16, (x1 - x0 + 1) * 16, (y1 - y0 + 1) * 16);
}
