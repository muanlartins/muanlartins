"""python3 scripts/rocket_league_test.py: the points from the game's log, and the sessions publishing themselves."""
import json
import sys
import tempfile
import threading
import time
import unittest
import urllib.error
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import rl_log  # noqa: E402
import rocket_league as rl  # noqa: E402


def queue_lines(at, playlist, rating, party=1):
    return (f"[0001.00] Matchmaking: Pre-divide PartyLeaderMMR: {rating}\n[0001.00] Matchmaking: PartyLeaderTier=(16)\n"
            f"[0001.00] Matchmaking: StartMatchmaking at {at} in SAM1 for playlists {playlist} on game server \n"
            f"[0001.00] Matchmaking: PreferredPlaylists.Length=(1) Party.GetOrderedPartyMemberIDs().Length=({party})\n")


def match(i, at, result, playlist=11, **k):
    return {"id": i, "at": at, "mode": "2v2", "playlist": playlist, "ranked": True, "result": result, "points": None, "mmr": None, **k}


class Points(unittest.TestCase):
    def test_reads_only_single_playlists(self):
        text = queue_lines("2026-12-23 12:06:46", "11", "51.1652") + queue_lines("2026-12-22 12:31:44", "4,3", "122.4")
        self.assertEqual(rl_log.queues(text), [["2026-12-23T12:06:46Z", 11, 51.1652, 1]])
        self.assertEqual(rl_log.points(51.1652), 1123)

    def test_fills_12_23(self):
        known = [["2026-12-23T12:50:55Z", 11, 54.1415], ["2026-12-23T12:57:51Z", 11, 54.5575], ["2026-12-23T13:06:49Z", 11, 54.0755]]
        a = match("a", "2026-12-23T12:57:20.000Z", "win", rank={"mmr": 1183})
        b = match("b", "2026-12-23T13:04:47.000Z", "loss", mmr=1182)
        rl_log.fill([a, b], known)
        self.assertEqual((a["points"], a["mmr"], b["points"], b["mmr"]), (8, 1191, -9, 1182))

    def test_leaves_doubt_alone(self):
        stale = [["2026-12-22T20:37:51Z", 10, 30.6345], ["2026-12-22T20:41:25Z", 10, 30.6345]]
        first = match("a", "2026-12-22T20:41:12.000Z", "win", 10, rank={"mmr": 713})
        self.assertEqual(rl_log.fill([first], stale), [])  # queued before the server counted it
        wrong = match("a", "2026-12-22T20:41:12.000Z", "loss", 10, rank={"mmr": 713})
        self.assertEqual(rl_log.fill([wrong], [["2026-12-22T20:50:00Z", 10, 31.2]]), [])  # a loss never gains

    def test_log_grows_and_rotates(self):
        with tempfile.TemporaryDirectory() as d:
            f = Path(d) / "Launch.log"
            f.write_text(queue_lines("2026-12-23 12:00:00", "11", "50.0"))
            log = rl_log.Log(Path(d))
            self.assertEqual(len(log.update()), 1)
            two = queue_lines("2026-12-23 12:10:00", "11", "50.5")
            cut = two.index("StartMatch")
            with f.open("a") as o:
                o.write(two[:cut])
            self.assertEqual(log.update(), [])
            with f.open("a") as o:
                o.write(two[cut:])
            self.assertEqual(len(log.update()), 1)
            f.rename(Path(d) / "Launch-backup-1.log")
            f.write_text(queue_lines("2026-12-24 12:00:00", "11", "51.0"))
            self.assertEqual([q[0] for q in log.update()], ["2026-12-24T12:00:00Z"])

    def test_saved_replays(self):
        text = ("Log: Log file open, 29/12/2026 13:16:40\n[0010.00] Log: LoadMap: MENU_Main_p\n"
                "[0100.00] Log: LoadMap: Park_P?Game=TAGame.GameInfo_Replay_TA?Replay=x.replay\n"
                "[0200.00] Log: LoadMap: Park_P?game=TAGame.GameInfo_Soccar_TA\n"
                "[0300.00] Log: LoadMap: Mall_P?Game=TAGame.GameInfo_Replay_TA?Replay=y.replay\n[0350.00] Log: closed\n")
        watched = rl_log.replays(text)
        self.assertEqual(watched, [["2026-12-29T16:18:20Z", "2026-12-29T16:20:00Z"], ["2026-12-29T16:21:40Z", "2026-12-29T16:22:30Z"]])
        seen = lambda start: rl_log.replayed(match("a", "2026-12-29T16:30:00.000Z", "loss", start=start), watched)  # noqa: E731
        self.assertEqual([seen("2026-12-29T16:19:00.000Z"), seen("2026-12-29T16:20:30.000Z"), seen("2026-12-29T16:25:00.000Z")], [True, False, False])

    def test_tier_never_crosses_a_family(self):
        self.assertEqual(rl.tier_after({"familia": "silver"}, "platinum-2", "win"), "platinum-2")
        self.assertEqual(rl.tier_after({"tier": "silver-3"}, "platinum-2", "loss", True), "platinum-2")
        self.assertEqual(rl.tier_after({"familia": "champion"}, "diamond-3", "win"), "champion-1")
        self.assertEqual(rl.tier_after({"familia": "platinum"}, "unranked", "win"), "platinum-1")

    def test_a_difference_over_two_matches_isnt_one_match(self):
        read = {"mmr": 735, "ganho": None, "leituras": 2}
        self.assertEqual(rl.settle(read, "win", 713)["points"], 22)
        self.assertIsNone(rl.settle(read, "win", 713, missed=True)["points"])


class Publishing(unittest.TestCase):
    def setUp(self):
        self.dir = tempfile.TemporaryDirectory()
        rl.DOCK, rl.STATE = Path(self.dir.name) / "dock", Path(self.dir.name) / "state.json"
        rl.log = lambda *a: None
        self.site, self.live = {}, False
        rl.publicar.ao_vivo = lambda: self.live
        rl.publicar.listar = lambda folder: [n.split("/")[-1] for n in self.site]
        rl.publicar.ler = self.site.get
        rl.publicar.por_varios = lambda files, message: self.site.update(files)
        rl.publicar.por = lambda path, value, message: self.site.update({path: json.dumps(value)})
        rl.rl_log.LOGS = Path(self.dir.name)
        self.game = rl.GAME = rl.Game()
        self.game.log = rl_log.Log(Path(self.dir.name))
        self.server = rl.ThreadingHTTPServer(("127.0.0.1", 0), rl.Request)
        threading.Thread(target=self.server.serve_forever, daemon=True).start()

    def tearDown(self):
        self.server.shutdown()
        self.server.server_close()
        self.dir.cleanup()

    def body(self, end="2026-12-21T13:00:00.000Z"):
        return {"id": "2026-12-21-0708", "start": "2026-12-21T10:08:00.000Z", "end": "", "startRanks": {},
                "outputs": [{"kind": "stream", "start": "2026-12-21T10:10:00.000Z", "end": end}],
                "matches": [match("on", "2026-12-21T10:18:00.000Z", "win"), match("off", "2026-12-21T13:20:00.000Z", "loss")],
                "ranks": [{"at": "2026-12-21T13:20:30.000Z", "mode": "2v2", "tier": "diamond-3", "mmr": 1}]}

    def post(self, body, version="v1", origin="https://muanlartins.com.br"):
        r = urllib.request.Request(f"http://127.0.0.1:{self.server.server_port}/sessoes", method="POST",
                                   data=json.dumps({"sessoes": [{"versao": version, "sessao": body, "eventos": None}]}).encode(),
                                   headers={"origin": origin, "content-type": "application/json"})
        with urllib.request.urlopen(r, timeout=5) as answer:
            return json.load(answer)["publicadas"]

    def quiet(self):
        for path in rl.DOCK.glob("*.json"):
            path.write_text(json.dumps({**json.loads(path.read_text()), "mudou": time.time() - 600}))

    def test_waits_then_publishes_once(self):
        path = "content/matches/2026-12-21-0708.json"
        self.assertEqual(self.post(self.body()), {})
        self.game.tick()
        self.assertEqual(self.site, {})  # just changed
        self.quiet()
        self.live = True
        self.game.tick()
        self.assertEqual(self.site, {})  # on air
        self.live = False
        self.game.tick()
        self.assertEqual([m["id"] for m in json.loads(self.site[path])["matches"]], ["on", "off"])
        self.assertEqual(self.post(self.body()), {"2026-12-21-0708": "v1"})
        self.assertEqual(self.post(self.body(), "v2"), {})  # corrected later: goes again

    def test_a_match_goes_to_one_session(self):
        self.site["content/matches/2026-12-21-1100.json"] = json.dumps({"matches": [{"id": "off"}, {"id": "on"}]})
        self.post(self.body())
        self.quiet()
        self.game.tick()
        out = json.loads(self.site["content/matches/2026-12-21-0708.json"])
        self.assertEqual(([m["id"] for m in out["matches"]], out["ranks"]), (["on"], []))

    def test_own_session_leaves_the_streams_matches(self):
        self.post(self.body())
        self.game.state["sessao"] = {"id": "2026-12-21-1000", "start": "2026-12-21T10:00:00.000Z", "startRanks": {}, "ranks": [],
                                     "matches": [match("on", "2026-12-21T10:18:00.000Z", "win"), match("off", "2026-12-21T13:20:00.000Z", "loss")]}
        self.game.publish("teste")
        self.assertEqual([m["id"] for m in json.loads(self.site["content/matches/2026-12-21-1000.json"])["matches"]], ["off"])

    def test_points_moved_off_the_record(self):
        log = Path(self.dir.name) / "Launch.log"
        rank = self.game.state["ranks"]["2v2"] = {"tier": "diamond-3", "division": 3, "mmr": 1054}
        log.write_text(queue_lines("2026-12-22 11:10:30", "11", "47.5"))
        self.game.follow_log()
        self.assertEqual(rank["mmr"], 1054)  # first run: the queue may be older than the total kept
        self.game.state["lidas"] = {"2v2": "2026-12-22T11:15:00.000Z"}
        with log.open("a") as f:
            f.write(queue_lines("2026-12-22 11:18:30", "11", "48.0", party=2))
        self.game.follow_log()
        self.assertEqual(rank["mmr"], 1054)  # in a party it may be someone else's
        with log.open("a") as f:
            f.write(queue_lines("2026-12-22 11:20:30", "11", "48.05"))
        self.game.follow_log()
        self.assertEqual(rank["mmr"], 1061)
        # A late line, from before the last match read, doesn't undo it.
        rank["mmr"], self.game.state["lidas"] = 1047, {"2v2": "2026-12-22T11:25:07.000Z"}
        with log.open("a") as f:
            f.write(queue_lines("2026-12-22 11:21:30", "11", "48.1"))
        self.game.follow_log()
        self.assertEqual(rank["mmr"], 1047)

    def test_only_the_match_being_played_counts(self):
        done = []
        self.game.finish = lambda winner: (done.append((self.game.match["guid"], winner)), self.game.finished.add(self.game.match["guid"]) if winner is not None else None)
        state = lambda guid, replay=False: ("UpdateState", {"MatchGuid": guid, "Players": [], "Game": {"PlaylistId": 11, "bReplay": replay}})  # noqa: E731
        event = lambda name, guid, **k: (name, {"MatchGuid": guid, **k})  # noqa: E731

        def play(*messages):
            done.clear()
            for name, data in messages:
                self.game.on_message({"Event": name, "Data": json.dumps(data)})
            return list(done)

        # A real one, a goal's replay in the middle; then training, which has no id, and leaving it.
        self.assertEqual(play(state("a"), event("RoundStarted", "a"), event("GoalReplayStart", "a"), state("a", True), event("GoalReplayEnd", "a"),
                              state("a"), event("MatchEnded", "a", WinnerTeamNum=0), event("MatchDestroyed", "a"), state(""), event("RoundStarted", ""),
                              event("MatchDestroyed", "")), [("a", 0)])
        # Left early: a loss, during a goal's replay too.
        self.assertEqual(play(state("b"), event("RoundStarted", "b"), event("GoalReplayStart", "b"), state("b", True), event("MatchDestroyed", "b")), [("b", None)])
        # A saved replay, announced or not.
        self.assertEqual(play(event("ReplayCreated", "c"), event("RoundStarted", "c"), state("c", True), event("MatchDestroyed", "c")), [])
        self.assertEqual(play(event("RoundStarted", "d"), state("d", True), event("MatchEnded", "d", WinnerTeamNum=1), event("MatchDestroyed", "d")), [])

    def test_a_replay_never_reaches_the_site(self):
        self.game.log.watched = [["2026-12-21T10:00:00Z", "2026-12-21T10:30:00Z"]]
        ids = self.game.watched_ids({"matches": [match("x", "2026-12-21T10:18:00.000Z", "loss"), match("y", "2026-12-21T11:00:00.000Z", "win")]})
        self.assertEqual(ids, {"x"})

    def test_missing_replays(self):
        rl.REPLAYS = Path(self.dir.name)
        (rl.REPLAYS / "x.replay").write_bytes(b"")
        self.game.state["jogadas"] = [{**match(i, rl.iso(time.time() - ago), "win"), "score": [1, 0]} for i, ago in (("old", 90000), ("saved", 900), ("lost", 60))]
        import aliados
        real, aliados.properties = aliados.properties, lambda path: {"MatchGUID": "saved"}
        self.addCleanup(setattr, aliados, "properties", real)
        self.game.check_replays()
        self.assertEqual([m["id"] for m in self.game.missing], ["lost"])

    def test_refuses_others(self):
        for body, origin in [(self.body(), "https://evil.example"), ({**self.body(), "id": "../../x"}, "https://muanlartins.com.br")]:
            with self.assertRaises(urllib.error.HTTPError):
                self.post(body, origin=origin)
        self.assertFalse(rl.DOCK.exists())


if __name__ == "__main__":
    unittest.main()
