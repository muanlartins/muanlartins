---
name: obs
description: Reading and changing OBS on the stream PC from WSL through obs-websocket - status, stats, scenes, audio tracks - without leaking its password. Use whenever OBS needs to be checked or changed.
---

# OBS from WSL

```sh
node scripts/obs.mjs                    # live? recording? scene, fps, skipped frames, CPU
node scripts/obs.mjs '[["GetSceneList", {}], ["GetInputList", {}]]'
```

- It reaches Windows at WSL's default route (`OBS_HOST` overrides) on port 4455, and reads the password
  from OBS's own config (`…\obs-studio\plugin_config\obs-websocket\config.json`). **Never print the password**
  or put it in a file, command line or the repo; the script masks the overlay keys (`#chave=`, `#obs=`) in what
  it prints. The Σ key and the Twitch Alerts Box URL are secrets too. Reading the collection's JSON yourself, print
  browser sources' URLs cut at `#`, never anything after it, not even "key names": the Alerts Box's fragment is the
  bare token, with no `key=` (on 2026-11-14 a listing that printed fragments' names printed it whole).
- Reading is always fine. **Changing** OBS (scenes, inputs, filters, audio tracks, output settings,
  starting/stopping the recording or stream) is Luan's call: ask first, and while he's live only make the change
  he asked for. Never restart or close OBS while he's live.
- Audio tracks are a bitmask per input (`SetInputAudioTracks` with `{"1": true, …, "6": false}`): 1 Tudo,
  2 Microfone, 3 Jogo, 4 Discord go to the recording; 5 "Live" is the stream's only (the "Spotify" source played
  music there until 2026-12-04, when Luan retired it: `RETIRED_SOURCES`).
- The main recording and "Gravar jogo" are **AV1** since 2026-11-27 (profile's `RecEncoder=obs_nvenc_av1_tex`,
  `"profile": "main"` in `recordEncoder.json`; the filter's `"encoder": "nvenc_av1"`, `SOURCE_RECORD_AV1` in `obs.py`):
  a 3h live wrote ~200 GB in H.264 and the Kingston NV2 (C:) slowed to ~20 MB/s as it filled, freezing the game in the
  second half of the lives (since 2026-12-11 everything records on the HD, `D:\Videos`: the profiles' RecFilePath,
  set by `replay_buffer_off()`, and the Source Record filters' `"path"`, `VIDEOS` in `obs.py`). Measured on a live's Rocket League, AV1 at the same CQP (OBS multiplies AV1's by 4) is 56% of
  H.264's size, at the same encoder load (~17% at p4). Câmera's stays H.264 CQP 18. Never switch codec in the middle
  of a day: `videos.py`'s join stream-copies a day's pieces. Before, the main recording: Hybrid MP4, NVENC CQP 22
  (`recordEncoder.json` in the profile; 18 until 11-06, measured under 1 VMAF point apart and ~40% smaller), preset p4, single pass, no look-ahead, no AQ since 2026-11-18. Change it
  only with OBS closed. OBS's NVENC (`obs_nvenc_h264_tex`) reads `preset` and `adaptive_quantization`; `preset2` and
  `psycho_aq` are the old encoder's keys and do nothing (until 11-18 every encode ran at the default p5 that way).
- **The video encoder is the budget.** The RTX 4070 has one NVENC; each 1080p60 H.264 encode takes, measured
  (2026-11-18, ffmpeg's h264_nvenc at CQP 22): p5 21%, p4 13%, p3 8%, p1/p2 6%. On 11-18 the stream (p5, two passes,
  look-ahead), the recording, two "Gravar jogo" and "Gravar câmera", all p5, ran it at 90–99% and the live lost 26.7%
  of its frames to encoding lag (OBS's log: "number of skipped frames due to encoding lag"; obs.mjs's "encode skipped"
  is that counter, and "stream skipped" only network drops). Read `nvidia-smi.exe encodersessions` (one line per encode)
  and `--query-gpu=utilization.encoder` before adding any output, filter or replay buffer that encodes. The stream stays
  p5 with its passes (what viewers see), without look-ahead since 2026-11-23 (`"lookahead": false` in the profile's
  `streamEncoder.json`; NVENC's default had it on, 8 frames: that live lost 1.0% of the main pipeline's frames to
  encoding lag against 0.1–0.2% on the Source Record files, which have none); everything that records goes p4
  (`ENCODER_LEVE` in `obs.py`). The VAR's replay buffers (OBS's own and Source Record's on "Gravar jogo") went with it on
  2026-11-24; since 2026-12-03 Rocket League's "Gravar jogo" keeps one again, 12 s (`LANCES` in `obs.py`), for the
  post-credits: the Partidas dock saves it on our goals and saves (vendor request `source-record`
  `replay_buffer_save`), through the encoder already recording the game, so it costs only memory.
- **The narrator** (Filtros dock's "Narrador", 2026-12-01; `filtros/narrador/`): a broadcast headset in 3D on his
  head, the stadium booth behind him (`privado/narrador/cabine.jpg`, the narrator short's picture: off the site), the
  game's crowd murmuring and roaring on every goal, and his voice through a narrator's mic: two OBS filters on the
  Microfone device, `Narrador · Rádio` (3-band EQ) and `Narrador · Estouro` (a hard compressor pushed up), between its
  Compressor and Limitador, off by default (`obs.py`'s `NARRATOR_VOICE`, added by `--apply`). The dock turns them on
  only while the narrator is the filter on with "Voz de microfone" (`SetSourceFilterEnabled`). OBS filters only: no
  delay, no AI. If his voice is ever stuck sounding like a radio, those two filters are on: turn them off in OBS.
- **The voice filters** (Filtros dock's "Voz no microfone", 2026-12-11; `public/stream/vozes.js`): one OBS filter
  on the Microfone, `Voz` (`obs.py`'s `VOICE`, between Compressor and the narrator's two), the "VST 2.x Plug-in"
  filter loading our own effect, `scripts/vozes/vozes.c` (pitch and formants by a phase vocoder, robot, ring, band,
  saturation, echo, room, a level match to his dry voice), built by `scripts/vozes/build.sh` (zig cc from PyPI, no
  install) and copied by `--apply` to `muanlartins-obs\vozes\vozes.dll` (OBS holds the file while open: update it
  with OBS closed). Off by default. The dock sends a voice as the filter's settings, `chunk_data` = the 16
  parameters as float32 base64 with `chunk_hash` empty (obs-vst applies them on every update), then turns it on;
  the camera filter on brings its own (`filtro` in `vozes.js`) unless "Voz do filtro" is off. Off, OBS skips it;
  on, 43 ms of delay with a pitch voice. `node scripts/vozes/amostras.mjs "<Live.mp4>" <s> <dur> <folder>` renders
  every voice over a stretch of a live's mic track to hear them. If his voice is ever stuck strange, the `Voz` filter
  is on: turn it off in OBS.
- **Campeonato** (2026-12-01, `campeonato.html`; `obs.py`'s `championship`): the scene for when he narrates a viewers'
  match as a spectator: Rocket League's capture on the whole screen, the overlay over it and the camera with its
  filters at (40, 770), 480×270. He hides the game's spectator HUD with H. It reads the game only through the
  Partidas dock (`muanlartins-campeonato`), which must be open; never add a client on the Stats API's ports for it.
- **The therapist** (Filtros dock's "Terapeuta", 2026-12-01; `filtros/terapeuta/`), for the "Terapia" scene
  (`consultorio.html`): Freud's round gold glasses in 3D, a grey beard and moustache grown in strands on his face's
  points (so it opens with his mouth), and the consultório behind him (`consultorio.jpg`, drawn from code); the dock's
  "Óculos", "Barba" and "Consultório" turn each off. `?oculos=` and `?barba=` fit them. Both the therapist's and the
  narrator's backgrounds take the Klein wall's blue out of the body mask's edge (it showed as a halo round him).
  The consultório plays its own music (`consultorio-musica.js`: bossa, the clock, the pen; a harp for a new patient)
  through OBS; its source's "Abaixa na voz" (a compressor keyed by the Microfone) ducks it ~8 dB while he talks.
  The chat isn't on screen there (2026-12-04), only the balloons of those in the room. The "Sala" dock
  (`sala-painel.html`, the Consultório dock until 2026-12-06; one tab per room, Terapia and Aula, turning to the scene
  on the air, which each room page writes to `sala:cena`) shows the divan and the three seats, or the Aula's nine desks: he puts anyone there by Twitch login, pins or lets
  go of whoever is there, or takes them out; the automatic rules fill the rest. Dock and scene talk through the
  site's storage (`consultorio:manual`, `consultorio:sala`; `aula:manual`, `aula:sala`), no password.
- **Scenes that bring their filter** (2026-12-04, the Filtros dock's `CENAS`): going to "Terapia" puts the Terapeuta
  on, to "Campeonato" the Narrador (with Luan's switches, so the narrator's mic too if "Voz de microfone" is on);
  leaving for another scene puts back what was on before, unless he picked another filter meanwhile. The dock hears
  it through obs-websocket's Scenes events, so it must be open and connected.
- Camera filters (`public/stream/filtros.html`): switched from the "Filtros" dock
  (`filtros-painel.html`, served from localhost:8126 too; `obs.py --apply` adds it with OBS closed), never by
  gestures (Luan, 2026-11-10). The dock (2026-11-12) has a dropdown with every filter by game (from the filters' folders, `filtros/index.js`, since
  2026-11-22: Celeste's Madeline and Badeline, which follow the game through its mod, `scripts/celeste-mod/`;
  Valorant's Phoenix, Sage and Sova with their faces from `public/valorant/agentes/`, then Rocket League's Octane,
  Fennec and the ball) and a power button beside it; picking one turns it on, the button turns the picked one off
  and on; under them, the one that's on's one-offs (each agent's abilities with their keys, the cars' Demolição and
  Flip), its switches, the cars' paint and animated decal (both cars; orange by default since 2026-11-13, against
  the blue behind Luan: ccamara's idea) and its gestures (Pop and the lens stay in the page, off the dock). Making a new one: the
  filtros skill. It tells the page with obs-browser's emit_event `muanlartins-filtro`
  (`{"filtro": "phoenix" | "sage" | "sova" | "celeste" | "badeline" | "bola" | "octane" | "fennec" | "nenhum", "opcoes": {"patrulha": true, "mudo": false, "cor": "laranja", "decalque": "chamas"}}`, and the one-offs `{"acao": ...}`:
  Phoenix's `blaze`, `flash`, `molotov`, `ult`; Sage's `barreira`, `lentidao`, `cura`, `ult`; Sova's `recon`, `choque`, `drone`, `ult`; the cars' `demo`, `flip`; Celeste's `dash`, `morte`, `morango`, `pena`, `eco`),
  which `scripts/obs.mjs` can send as well (`CallVendorRequest`). Phoenix's, Sova's and Sage's effects are drawn by `vfx.js` from the game's textures
  and values (each filter's folder under `filtros/`, textures in `privado/valorant/`), and Sova's bow, arrows
  and Owl Drone and Sage's orb and wall are the game's models from there too; without them their abilities do nothing
  but Phoenix's flash. Sage's look is her character-select model (Luan's download, `privado/sage.glb`).
  One gesture per agent stays on purpose (Luan, 2026-11-11: one signature ability each): Phoenix's flash (a snap),
  Sova's drone (both palms open to the camera) and Sage's barrier (forearms crossed in an X in front of the chest, then opened), besides Sova's bow (one fist against the other opens it, pulling the hands
  apart draws it, opening a hand shoots the Recon Bolt). Luan's call: a gesture needn't mimic its ability, it should
  be easy to do. Sova's look has a switch in the dock, "Coruja sobrevoando" (`opcoes.patrulha`, kept in the dock):
  the drone flies behind him all the while, and the drone ability is then that drone. The abilities have the
  games' own sounds (2026-11-12, `sfx.js`): cues made by `scripts/filtros_sons.py` into `privado/sons/` from
  `~/.local/share/valorant-extract/sons.sh phoenix|sova|sage` and `~/.local/share/rl-extract/run.sh` (re-run all three
  after a patch); the dock's "Sons dos filtros" (`opcoes.mudo`) turns them off for every filter. Its "Gorro de Natal" (`opcoes.gorro`) puts the Santa hat (`gorro.js`) on his head over any filter or none: off until Luan turns it on, and kept as he left it (until 2026-11-18 it came on by itself through December, which kept the camera and the face tracker running every live of the month). With only the hat on, the page draws its own camera (like a filter), so OBS's Câmera is covered there too. They reach the
  stream only because "Filtros" has "Control audio via OBS" on (`reroute_audio`, monitored like Sons, so Luan hears
  them; set by hand in Live.json and Shorts.json on 2026-11-12 and kept by `obs.py`'s `SYNC`); without it the page
  plays them straight to Windows' speakers. One browser
  source "Filtros", 1280×720 (the camera's size), just above Câmera in RL + chat, Valorant + chat, Conversa, Terapia,
  Respiração and Fim and placed over it in each like Câmera itself (`obs.py`'s `PLACED` keeps the place in step on `--apply`);
  the page is the camera's box, clear with no filter. Until 2026-11-13 it was full screen and the page moved its box
  on obs-browser's `obsSceneChanged`, which OBS fires only once a transition has ended: for ~0.2 s after the
  stinger the game scene showed the filter in Conversa's box. The Shorts collection's Filtros has
  `?caixa=0,0,1920,1080` (the whole page, in a 1920×1080 page's pixels) and is placed over its camera the same way. The page opens NVIDIA Broadcast's camera only while a filter or the hat is on, lets it go 3 s after, and opens it again when it stops sending frames (2026-11-18: held with nothing on, Broadcast served two apps at once, ~1 CPU core; and after a camera restart mid-live the page stayed dark until a refresh). It loads `http://localhost:8126/stream/filtros.html`, served from this working copy by
  "Filtros muanlartins.vbs" in Startup (log `~/.cache/muanlartins/filtros.log`), because Phoenix's and Sova's models
  and the game's extracted effects (`public/stream/privado/`, gitignored) must never reach the site. OBS has to start with
  `--enable-media-stream --use-fake-ui-for-media-stream` (set on the Public Desktop shortcut and a user Start Menu
  one, "OBS Studio (filtros)", and since 2026-11-09 the system Start Menu one too, edited elevated with Luan's UAC OK;
  an OBS update may recreate it without them), or the page's camera is refused (the page then retries every 5 s and
  logs `câmera NotAllowedError`; its HUD shows only with `?debug`). To debug,
  add `?debug` to the source's URL: the HUD shows fps, model times and why it's idle; its console errors land in
  OBS's log as `[obs-browser: 'Filtros']`.
  To see a filter without OBS (not while he's live): headless Chrome with `--use-fake-device-for-media-stream
  --use-fake-ui-for-media-stream --use-file-for-fake-video-capture=<clip>.y4m` (a few seconds of a live's
  `Câmera.mkv` through ffmpeg, already framed, so add `?zoom=1`); `?debug` also exposes `window.filtros` (state,
  uniforms, `acao`). Swiftshader runs it at well under 1 fps: `scripts/filtros_teste.py` (the filtros skill) runs a
  filter's one-offs on a clock that moves 1/30 s per frame and screenshots them at the seconds wanted.
  With an agent on, Luan's hair around the agent's is painted over with the camera's background:
  `public/stream/camera-fundo.png` (NVIDIA Broadcast's virtual background, from `brand/build.py`) plus what the
  page has seen behind him since it loaded; if he changes the virtual background, rebuild it (the page checks it
  against the frame and stops erasing while they don't match: `?debug` shows "fundo ok" or "não bate"). For a
  headless test with a framed clip, pass `?fundo=` a copy cropped like Enquadramento.
- The camera's framing is OBS's, not NVIDIA Broadcast's: auto frame is off (Luan, 2026-11-08; the virtual
  background stays on) and a "Enquadramento" crop filter, first on Câmera in all three collections (Live, Shorts,
  Vídeo), crops him at 1.5× (`CAMERA_CROP` in `brand/twitch/obs_shorts.py`), in pixels of the camera as OBS opens
  it: Câmera keeps the device's default, 1920×1080 at 30 fps (its log's "[DShow Device: 'Câmera'] settings updated";
  a crop worked out for 1280×720 made the live smaller than the camera filters from 11-12 to 12-01, so check that line
  before retuning, and keep `filtros.html`'s default `?zoom`/`?foco` the same framing). If he moves the camera, retune
  it there and on the three sources (SetSourceFilterSettings, switching collections while he's not live).
- The end of the live, "Fim" (2026-11-10; one scene since 2026-12-12): `public/stream/encerramento.html` (source
  "Tela · Encerramento", restart when active, permission 5) over Câmera at (64, 64) 704×396, with Filtros between
  them, and "Tela · Jogadas" (`jogadas.html`, the plays' picture, sound monitored) at the bottom, under Câmera. The old "Tela · Fim" (`intervalo.html?tela=fim`) left the collection through `RETIRED_ITEMS` in
  `obs.py`. Follows, subs, gifts, bits and raids reach the end of the live only from the Efeitos dock signed in to Twitch with
  the credits' scopes (its "Créditos de hoje" line says when it needs Conectar again) and open during the live: it
  keeps the day and sends it as `muanlartins-creditos`. Viewers, Pix, the score and the next live come without it.
- Ad breaks (2026-11-11): the "Anúncios" dock (`public/stream/anuncios.html`, from the site; `obs.py --apply` adds it
  and takes out the old "Ads" dock, a PowerShell server on localhost:17563 from a Windows session, retired). Twitch's
  Ads Manager keeps the schedule (Manual, 3 min every 60 min, the least that keeps pre-rolls off for incoming viewers;
  First Ad Delay 1 min; Auto Snooze off; subs ad-free; chat countdown on). The dock signs in to Twitch itself (device
  flow, the site's app, scopes `channel:read:ads channel:manage:ads channel:edit:commercial`), runs the hour's break
  between matches (Conversa, Já volto, Valorant's menus from `valorant.py`) from 5 min before, snoozes it mid-match,
  beeps in Luan's headset only, and sends `muanlartins-anuncios` to the sources: Começando's clock
  (`intervalo.html?tela=comecando` without `?minutos`) counts down to the end of the opening break. Its header has the
  rules. The first break it runs by hand checks whether Twitch restarts its timer; if not, the dock turns the
  between-matches break off for good (its storage, `reinicia`). When a break starts (2026-12-15) it has StreamElements' bot say in chat
  that the ad is mandatory and out of our hands (the JWT reaches the dock once through `scripts/anuncios_se.sh`, an
  obs-websocket custom event), and its `muanlartins-anuncios` turns the live captions on in every scene until it ends
  (`legenda.js`; the "Legendas" source, `legendas.html`, in the scenes without a stand).
- When F2/F4 or the sounds do nothing, check the docks first: OBS's log should show 4 websocket clients from
  127.0.0.1 within seconds of "Startup complete" (Partidas, Efeitos, Filtros, Anúncios). A dock that never connects
  died loading: open its URL with `#obs=x` in headless Chrome and look for a page error (on 11-10/11 Efeitos' top-level
  `const history` shadowed window.history, so the `#obs=` handling threw and F2/F4/F8 were dead until fb3ab5f). Then
  fire the trigger yourself (`TriggerMediaInputAction` RESTART on "Gatilho · …") and watch `CurrentProgramSceneChanged`.
- obs-browser's `emit_event` goes through OBS's own data format, which keeps **only arrays of objects**: an array of
  strings or numbers in `event_data` reaches the pages empty (obs-websocket's `obs_data_set_json_array` skips every
  non-object). On 11-11 the VAR's booth showed the question and the clock but no options, votes or line, and on
  11-23 Conversa's end card read "undefined–undefined" for the match's score. Send such state as JSON text (the
  Partidas dock's `{ dados: JSON.stringify(...) }`, read with `numerosDe()` in `numeros.js`), and when testing a page,
  pass the event through that rule rather than dispatching it raw. (BroadcastCustomEvent, dock to dock, stays JSON.)
- The VAR (F8: an instant replay voted by the chat, `var.html`, `scripts/replay.py`, Source Record's and OBS's replay
  buffers, the "VAR · …" scenes and stinger) was retired on 2026-11-24 (Luan: "não acho que ele esteja funcionando
  bem"); `obs.py --apply` takes out what's left of it (`RETIRED_SCENES`, `RETIRED_SOURCES`, `RETIRED_TRANSITIONS`)
  and turns the profiles' Replay Buffer off.
- OBS must always be started from a shortcut (all three carry `--enable-media-stream --use-fake-ui-for-media-stream`),
  never `obs64.exe` bare: on 2026-11-11 a Windows session restarted it bare and the camera filters lost the camera
  (`câmera NotAllowedError` every 5 s in the log). From WSL: `cmd.exe /c start "" "C:\Users\Public\Desktop\OBS Studio.lnk"`;
  check the log's "Command Line Arguments" line. The current transition is the stinger "muanlartins"; it had been
  left on "Cortar" since 11-08/11-10 (the Efeitos dock before d0aaa3f set OBS's current transition), and was set back
  on 2026-11-11.
- Twitch's alerts ("Alertas", the Alerts Box) are on tracks 1 and 5 and on "Monitorar e enviar", like Pix and
  Sons, so Luan hears them too: the installed source had monitoring off until 2026-11-10 (the stream heard the subs,
  he didn't), and was found off again on 2026-11-19 (set back with OBS closed): check it with the rest. The page's "AlertsFeatureLaunchFlags: unauthenticated" GraphQL error on load is in every log since
  11-08 and harmless.
- Don't change Câmera's settings or its filters while OBS records: on 11-09 at 21:29, during the live, websocket
  clients from WSL changed the camera twice in 4 s (the second time its device settings); Source Record stopped the
  camera's file ("Gravar câmera") and OBS crashed tearing it down (`Crash 2026-11-09 21-29-43.txt`,
  `video_output_disconnect2`), so the live came out in pieces.
- **One "Gravar jogo" at a time** (2026-11-18): once a capture has been on screen its Source Record encodes until OBS
  closes, the replay buffer even with nothing recording and the game gone (black frames). So the Efeitos dock
  (`gravarSoOJogo` in `efeitos.html`) keeps on only the "Gravar jogo" of the game on screen (in Jogo, the game capture that's on there, whatever
  the overlay: on 2026-12-06 Celeste was put in by hand and Rocket League's went on recording black), turning the others
  off first (other scenes leave them as they are, so the Jogo file goes on between matches), and turns all
  off once neither the stream nor the recording runs. Turning the filter off and on is the plugin's own stop/start (a
  file ends, a new one starts); changing its settings while it records is not (the 11-09 crash).
- **"Gravar câmera" only while the camera is open** (2026-12-04): on with the camera off (2×2, the dock keeps it off
  the air), it opened NVENC the moment the recording started, failed ("Frame Dimension less than the minimum") and
  retried until the dock had the camera up, and one retry crashed OBS as the stream started (`Crash 2026-12-03 14-01-42`,
  `Crash 2026-12-04 13-00-21`: source-record.dll → `obs_encoder_video_tex_active`). So the Efeitos dock
  (`cameraSoNoAr`) turns the filter off before it turns the camera off, and on once the camera has its real size; the
  camera's file starts a second or two after the recording. Seen on and the camera off with OBS closed? Turn it off.
- Source Record filters write files of their own while OBS records: "Gravar câmera" on Câmera (`… câmera.mkv`)
  and "Gravar jogo" on Rocket League (`… jogo.mkv`, the game without camera or overlays, AV1 CQP 22 since 2026-11-27, its own sound;
  added 2026-11-05). `videos.py` files both.
- Shorts have their own profile and scene collection, "Shorts" (1080×1920; `brand/twitch/obs_shorts.py --apply`
  with OBS closed), and so do commented videos, "Vídeo" (1920×1080, folder `profiles\Video`;
  `brand/twitch/obs_video.py --apply`). RLR's studio switches to them to record and back; never switch while live.
- **One game scene of each for every game** (Luan, 2026-11-24: "organiza as cenas", the day Valorant was archived):
  "Jogo" (with "Lance ruim" and "VAR" as scenes of their own that day; that evening Lance ruim became a layer inside
  Jogo and the VAR was retired), in the order Começando, Conversa, Jogo, Terapia, Já volto, Fim (and "Lance ruim", the
  layer's nested scene, after them). On 2026-12-01 the breathing "Terapia" became "Respiração" (F3; `obs.py`'s
  `RENAMED`, once, the scene and its "Tela ·" source with their hotkey and transition) and "Terapia" the therapist's
  scene (`consultorio.html`, camera at (48, 64), 960×540).
  Jogo holds every game's capture and overlay; the game on screen is whichever's items are on: the Efeitos dock's
  "Jogo na cena" (Rocket League: "Rocket League" + "Overlay · Jogo + chat"; Celeste: "Captura · Diversos" + "Overlay ·
  Celeste + chat"; Outro jogo: "Captura · Diversos" + "Overlay · Diversos + chat"), or their eyes in OBS; the dock reads
  it back from OBS (`SceneItemEnableStateChanged`) for F2, F4 and "Gravar jogo". Lance ruim is a layer hidden at
  the top of Jogo (below), so the game goes on under it whatever it is. One stand,
  "Torcida", for every game. The paragraphs below about per-game scenes are the history; the docks still drive those
  names, for the archived collection.
- **Valorant is archived** (2026-11-24, Luan: the channel is all Rocket League now, Celeste on weekends): OBS's scene
  collection "Valorant (arquivo)" is the whole "Live" collection as it was that day, with "Valorant + chat", "Lance
  ruim · Valorant", "VAR · Valorant" and their sources (Scene Collection menu; never switch while live). "Live" kept
  none of Valorant's (nor "Torcida · Diversos"); `obs.py` keeps their definitions (`ARCHIVED`). The Riot reader's
  startup script went to `C:\Users\muanl\Documents\muanlartins-obs\arquivo\Valorant muanlartins.vbs`, and the
  agents' rewards are off on Twitch (`arquivada` in the Efeitos dock's `REWARDS`) and off the Filtros dock
  (`ARQUIVADOS` in `filtros/index.js`). Bringing it back: the startup script to Startup, Valorant's capture and overlay
  as a fourth choice in Jogo (`JOGOS` in `efeitos.html`, `jogo` in `obs.py`), the flags emptied.
- Luan's choice: Discord is hidden in the game scenes and Conversa, and the browser in the game scenes. One scene
  per game, always with the chat: "RL + chat" and "Valorant + chat" (2026-11-10: he dropped the ones without it,
  "Jogo" and "Valorant", and "Jogo + chat" became "RL + chat"; until 2026-11-24 the docks and pages went by these names).
- Any other game (Luan, 2026-11-14: "uma cena para jogos diversos, onde customizações específicas de jogo não se
  apliquem"): "Diversos + chat" (the Efeitos dock's `div`). Its capture, "Captura · Diversos", is OBS's "any fullscreen application", so a new game needs no setup as
  long as it runs fullscreen or borderless (a windowed one: pick its window in the capture's properties); it has
  "Gravar jogo" like the others. Framed like every game scene (below);
  `palco.html?jogo=diversos` (no rank or record; Celeste's numbers while its mod is connected) and `torcida.html?jogo=diversos`
  (the stand cheers no goals, saves, rounds or matches; Σ in Rocket League's ranks, as the site shows them; the chat,
  arrivals and captions as ever). The Partidas dock never cuts away from it (no matches to follow) and the
  Anúncios dock treats it as play. `obs.py --apply` copies the stand's `#chave=` from "Torcida" into the new
  source, never printing it.
- Celeste has a scene of its own (2026-11-22, made live): "Celeste + chat · Diversos", over Diversos' own capture
  and stand. Keep "Diversos" in its name: the Efeitos dock finds the game by it, for F2, F4 and "Gravar jogo". Since
  every game is framed it's Diversos + chat without the keyboard.
- **Every game scene is framed** (Luan, 2026-11-23, after Celeste's: one layout, room for the stand, nothing over the
  game): RL + chat, Valorant + chat, Diversos + chat and Celeste's then, "Jogo" since 2026-11-24. The capture 1600×900 at
  (320, 0) with OBS's Area filter, the camera and Filtros 288×270 at (16, 774), the
  overlay `palco.html?jogo=…` (the sources keep their names: "Overlay · Jogo + chat" is Rocket League's), the stand
  at (0, 0) (its page draws it over palco's whole band under the game since 2026-12-01; moved to (348, 0) until then), Pix at (0, 0) (`pix.html` puts its call in the column by the scene's name: a new game scene goes
  in its `PALCO` list) and the alerts at (570, 130). `--apply` puts all of them in place (`PLACED`) and the overlays'
  URLs (`SOURCE_SETTINGS`); a scene laid out by hand goes back to this on the next `--apply`. Until that day the camera
  sat over the game at (44, 740), Valorant's at (44, 44) over the minimap, with `jogo.html` (the commented videos'
  frame still).
- Effects (2026-11-07): "Lance ruim" (since 2026-11-24 a layer, the nested scene "Lance ruim" hidden at the top of
  Jogo with Câmera, Filtros and lance.html: the Efeitos dock sets its camera and filter where Jogo has them, shows it,
  zooms them to the whole screen while the filters make him Sigma, and hides it; `obs.py --apply` made it one
  (`layer`); until then a scene, per game and then with Jogo inside it, cut in and out) and
  "Respiração" ("Terapia" until 2026-12-01; on its stinger "Água"), and the sounds: the browser source "Sons" (`public/stream/tocador.html`) plays them when the dock hears a
  hotkey restart its trigger, a media source "Som · …" with `gatilho.webm`, no sound at all (media sources play once when OBS loads, so
  real sounds there went off all at once). Hotkeys are on the F-row (Rocket League binds F1 and F10): F2 Lance ruim,
  F3 Respiração, F4 back to the scene before (from Respiração, the scene it came from; from Conversa or Já volto, the
  last scene before it; nothing in a game scene; never a fixed scene, Luan 2026-11-10), F5 palmas, F6 uuuh, F7 tambor.
  F2 and F4 are triggers too ("Gatilho · …", since 2026-11-08), so the dock decides; it reads the game from the
  scene names on screen, never a remembered one, and shows under its buttons where F4 would go. Lance ruim is only
  ever fired by hand. OBS's log lists every switch ("User switched to scene"), the dock's too: the place to see what
  F2/F4 did during a live.
- Valorant (2026-11-08): the scene "Valorant + chat", Rocket League's with its
  own capture "Captura · Valorant" (with "Gravar jogo"), "Overlay · Valorant + chat" and "Torcida · Valorant". Pix is
  the same source; pix.html moves its corner by the scene's name. `obs.py --apply` refuses a key OBS already uses. OBS's own
  fade has a name in its language ("Esmaecer"); the dock finds it by kind.
  `brand/twitch/obs.py --apply [--dry-run]` adds what's missing to the live collection without touching the rest.
- Changes made by hand or by websocket should also land in `brand/twitch/obs.py`, which generates the scene
  collection (`python3 brand/twitch/obs.py [stinger path] [alerts URL] > muanlartins.json`; the alerts URL is a
  secret: pass it on the command line, never commit it).
- Useful requests: `GetStats` (fps, `renderSkippedFrames`, `outputSkippedFrames`, CPU), `GetStreamStatus`
  (`outputSkippedFrames`, `outputCongestion`), `GetRecordStatus`, `GetSceneItemList`, `CreateRecordChapter`
  (Hybrid MP4, OBS 30.2+).
