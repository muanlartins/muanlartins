// MuanlartinsGuia: the guide inside the game (README.md beside src/). It points at what the save still misses and
// touches nothing else: no hook changes a level, the player or the save, and a failure in here is logged once
// (Everest's log.txt, tag MuanlartinsGuia) and never reaches the game.
//
//   Bussola.cs   the arrow and the card in the level
//   Mapa.cs      the map of what's missing (M, or the pause menu)
//   Painel.cs    what each checkpoint has, on the chapter's card
//   Itens.cs     what's missing and each one's trick
//   Rotas.cs     the way there

using System;
using System.Collections.Generic;
using Microsoft.Xna.Framework.Input;

namespace Celeste.Mod.MuanlartinsGuia {
    public class MuanlartinsGuiaSettings : EverestModuleSettings {
        public bool Bussola { get; set; } = true;
        public bool Morangos { get; set; } = true;

        [DefaultButtonBinding(0, Keys.M)]
        public ButtonBinding Mapa { get; set; }

        [DefaultButtonBinding(0, Keys.N)]
        public ButtonBinding Alternar { get; set; }
    }

    public class MuanlartinsGuiaModule : EverestModule {
        public static MuanlartinsGuiaModule Instance;
        public static MuanlartinsGuiaSettings Ajustes => (MuanlartinsGuiaSettings) Instance._Settings;
        public override Type SettingsType => typeof(MuanlartinsGuiaSettings);
        private static readonly HashSet<string> falhas = new HashSet<string>();

        public MuanlartinsGuiaModule() {
            Instance = this;
        }

        public override void Load() {
            Bussola.Ligar();
            Painel.Ligar();
#if TESTE
            Teste.Ligar();
#endif
        }

        public override void Unload() {
            Bussola.Desligar();
            Painel.Desligar();
        }

        public static void Seguro(string onde, Action acao) {
            try {
                acao();
            } catch (Exception e) {
                if (falhas.Add(onde)) Logger.Warn("MuanlartinsGuia", $"{onde}: {e}");
            }
        }
    }
}
