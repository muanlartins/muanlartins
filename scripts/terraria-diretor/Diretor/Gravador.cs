using System;
using System.Collections.Concurrent;
using System.IO;
using System.Threading;
using Microsoft.Xna.Framework;
using Microsoft.Xna.Framework.Graphics;
using Terraria;

namespace Diretor;

/// <summary>
/// Keeps what the game draws, read back from the screen after each frame (Main.DoDraw). A clip is every other frame
/// (30 per second) at half size, one pixel of each 2×2, which is lossless for Terraria's art (it doubles every pixel),
/// raw RGBA in one file (written off the main thread) for scripts/terraria_diretor.py to encode. A photo is one frame
/// at full size, cut to the scene's rectangle, raw the same way.
/// </summary>
public static class Gravador
{
	private static FileStream arquivo;
	private static BlockingCollection<byte[]> fila;
	private static Thread escritor;
	private static Color[] tela;
	private static int largura, altura, quadros, tick;
	private static string nome, caminho;
	private static string fotoCaminho, fotoNome;
	private static Rectangle? fotoRecorte;

	private static Rectangle? recorte;
	private static Rectangle area;
	private static bool tickNovo;

	/// <summary>A game tick went by: the next frame drawn is one to keep (every other one, for 30 a second).</summary>
	public static void NovoTick() => tickNovo = true;

	public static void Comecar(string path, Rectangle? corte, string cena)
	{
		recorte = corte;
		caminho = path;
		nome = cena;
		quadros = 0;
		tick = 0;
		largura = altura = 0;
		arquivo = File.Create(path);
		fila = new BlockingCollection<byte[]>(120);
		escritor = new Thread(() =>
		{
			foreach (var quadro in fila.GetConsumingEnumerable())
				arquivo.Write(quadro, 0, quadro.Length);
		}) { IsBackground = true };
		escritor.Start();
	}

	public static void Parar()
	{
		if (arquivo == null)
			return;
		fila.CompleteAdding();
		escritor.Join();
		arquivo.Dispose();
		arquivo = null;
		File.WriteAllText(Path.ChangeExtension(caminho, ".json"), $"{{\"w\": {largura}, \"h\": {altura}, \"frames\": {quadros}, \"fps\": 30}}\n");
		Sistema.Estado("pronto " + nome);
	}

	public static void Cancelar()
	{
		if (arquivo == null)
			return;
		fila.CompleteAdding();
		escritor.Join();
		arquivo.Dispose();
		arquivo = null;
	}

	/// <summary>The next frame drawn is the photo: the world rectangle `recorte` (in world pixels), or the whole screen.</summary>
	public static void PedirFoto(string path, Rectangle? recorte, string cena)
	{
		fotoCaminho = path;
		fotoRecorte = recorte;
		fotoNome = cena;
	}

	private static Color[] Ler(GraphicsDevice gd, out int w, out int h)
	{
		w = gd.PresentationParameters.BackBufferWidth;
		h = gd.PresentationParameters.BackBufferHeight;
		if (tela == null || tela.Length != w * h)
			tela = new Color[w * h];
		gd.GetBackBufferData(tela);
		return tela;
	}

	public static void Quadro()
	{
		if (fotoCaminho != null)
			Foto();
		if (arquivo == null || !tickNovo)
			return;
		tickNovo = false;
		if (tick++ % 2 != 0)
			return;
		var pixels = Ler(Main.instance.GraphicsDevice, out int w, out int h);
		if (largura == 0)
		{
			// The scene's rectangle, on screen, in whole pairs of pixels; the whole screen without one.
			area = new Rectangle(0, 0, w, h);
			if (recorte is Rectangle r)
				area = Rectangle.Intersect(area, new Rectangle(r.X - (int)Main.screenPosition.X, r.Y - (int)Main.screenPosition.Y, r.Width, r.Height));
			area = new Rectangle(area.X & ~1, area.Y & ~1, area.Width & ~3, area.Height & ~3);
			largura = area.Width / 2;
			altura = area.Height / 2;
		}
		var saida = new byte[largura * altura * 4];
		int i = 0;
		for (int y = 0; y < altura; y++)
		{
			int linha = (area.Y + y * 2) * w + area.X;
			for (int x = 0; x < largura; x++)
			{
				var c = pixels[linha + x * 2];
				saida[i++] = c.R;
				saida[i++] = c.G;
				saida[i++] = c.B;
				saida[i++] = 255;
			}
		}
		fila.Add(saida);
		quadros++;
	}

	private static void Foto()
	{
		var pixels = Ler(Main.instance.GraphicsDevice, out int w, out int h);
		var tela = new Rectangle(0, 0, w, h);
		var area = tela;
		if (fotoRecorte is Rectangle r)
			area = Rectangle.Intersect(tela, new Rectangle(r.X - (int)Main.screenPosition.X, r.Y - (int)Main.screenPosition.Y, r.Width, r.Height));
		if (area.Width <= 0 || area.Height <= 0)
		{
			Sistema.Estado($"erro {fotoNome}: recorte {fotoRecorte} fora da tela {Main.screenPosition} {w}x{h}");
			fotoCaminho = null;
			return;
		}
		var saida = new byte[area.Width * area.Height * 4];
		int i = 0;
		for (int y = 0; y < area.Height; y++)
			for (int x = 0; x < area.Width; x++)
			{
				var c = pixels[(area.Y + y) * w + area.X + x];
				saida[i++] = c.R;
				saida[i++] = c.G;
				saida[i++] = c.B;
				saida[i++] = 255;
			}
		File.WriteAllBytes(fotoCaminho, saida);
		File.WriteAllText(Path.ChangeExtension(fotoCaminho, ".json"), $"{{\"w\": {area.Width}, \"h\": {area.Height}, \"frames\": 1, \"fps\": 1, \"foto\": true}}\n");
		fotoCaminho = null;
		Sistema.Estado("pronto " + fotoNome);
	}
}
