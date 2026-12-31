import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import {
  clampInt,
  isValidRoomProgressUpdate,
  isValidRoomState,
  parseFriendGroups,
  sanitizeGameSessionInput,
  sanitizeText,
} from "../lib/validation.ts";
import {
  OXYAIN_GAMES,
  getGameGroup,
  scaleGameXp,
} from "../lib/oxyain-data.ts";
import { LOGIC_MEMORY_INSTRUCTIONS } from "../lib/game/instructions.ts";
import {
  drawNonRepeatingDeck,
  fisherYates,
  generateUnique,
  shuffleQuestionOptions,
} from "../lib/game/random-deck.ts";
import { soundFX } from "../lib/game/sound.ts";

describe("validation helpers", () => {
  it("sanitizes control characters, tags, and trims length", () => {
    assert.equal(sanitizeText("  <b>Alex</b>\n\t  ", 20), "bAlex/b");
    assert.equal(sanitizeText("abcdef", 4), "abcd");
    assert.equal(sanitizeText(123, 10), "");
  });

  it("clamps integers safely", () => {
    assert.equal(clampInt(150, 0, 100, 10), 100);
    assert.equal(clampInt(-5, 0, 100, 10), 0);
    assert.equal(clampInt("42.7", 0, 100, 10), 43);
    assert.equal(clampInt("not-a-number", 0, 100, 10), 10);
  });

  it("validates friend groups from untrusted storage", () => {
    const valid = parseFriendGroups([
      {
        id: "g1",
        name: "  Weekend Squad  ",
        code: "oxy-ab12",
        createdAt: "2026-01-01T00:00:00.000Z",
        members: [
          { id: "m1", name: "Alex", xp: 999999, isSelf: true },
          { id: "", name: "Invalid", xp: 10 },
        ],
      },
      null,
      { broken: true },
    ]);
    assert.equal(valid.length, 1);
    assert.equal(valid[0].name, "Weekend Squad");
    assert.equal(valid[0].code, "OXY-AB12");
    assert.equal(valid[0].members.length, 1);
    assert.equal(valid[0].members[0].xp, 100_000);
  });

  it("validates and clamps game session submissions", () => {
    assert.equal(
      sanitizeGameSessionInput({
        slug: "../evil",
        score: 100,
        bestStreak: 5,
        xpEarned: 10,
      }),
      null,
    );
    const ok = sanitizeGameSessionInput({
      slug: "number-rush",
      mode: "drill",
      score: 9999999,
      bestStreak: 2000,
      accuracy: 120,
      xpEarned: 5000,
    });
    assert.deepEqual(ok, {
      slug: "number-rush",
      mode: "drill",
      score: 1_000_000,
      bestStreak: 1_000,
      accuracy: 100,
      xpEarned: 100,
    });
  });

  it("validates multiplayer room state and progress payloads", () => {
    assert.equal(
      isValidRoomState({
        code: "ABC123",
        hostId: "p-1",
        status: "waiting",
        players: [],
        settings: {},
        seed: 42,
      }),
      true,
    );
    assert.equal(isValidRoomState({ code: "bad!", status: "waiting" }), false);
    assert.equal(
      isValidRoomProgressUpdate({
        playerId: "p-1",
        distanceM: 120,
        lane: 1,
        speedKmh: 85,
        finished: false,
      }),
      true,
    );
    assert.equal(
      isValidRoomProgressUpdate({
        playerId: "p-1",
        distanceM: -10,
        lane: 1,
        speedKmh: 85,
        finished: false,
      }),
      false,
    );
  });
});

describe("game catalog & instruction coverage", () => {
  it("scales XP rewards by 1/100 with floor of 1 for positive values", () => {
    assert.equal(scaleGameXp(2000), 20);
    assert.equal(scaleGameXp(10), 1);
    assert.equal(scaleGameXp(0), 0);
  });

  it("orders Recall Grid before Number Rush in the catalog", () => {
    const recallIdx = OXYAIN_GAMES.findIndex((g) => g.slug === "recall-grid");
    const rushIdx = OXYAIN_GAMES.findIndex((g) => g.slug === "number-rush");
    assert.ok(recallIdx !== -1 && rushIdx !== -1);
    assert.ok(recallIdx < rushIdx, `Expected recall-grid (${recallIdx}) before number-rush (${rushIdx})`);
  });

  it("has plain instructions for every Logic & Memory game", () => {
    const logicGames = OXYAIN_GAMES.filter(
      (g) => getGameGroup(g) === "logic-memory",
    );
    assert.equal(logicGames.length, 12);
    for (const game of logicGames) {
      const spec = LOGIC_MEMORY_INSTRUCTIONS[game.slug];
      assert.ok(spec, `Missing instructions for ${game.slug}`);
      assert.equal(spec.steps.length, 3);
    }
  });
});

describe("random-deck utilities", () => {
  it("shuffles without losing elements", () => {
    const input = [1, 2, 3, 4, 5, 6];
    const out = fisherYates(input);
    assert.deepEqual([...out].sort((a, b) => a - b), input);
  });

  it("preserves correct option after shuffling question choices", () => {
    const q = {
      id: "q1",
      prompt: "2+2?",
      options: ["3", "4", "5", "6"],
      correctIndex: 1,
    };
    const shuffled = shuffleQuestionOptions(q);
    assert.equal(shuffled.options[shuffled.correctIndex], "4");
    assert.equal(shuffled.options.length, 4);
  });

  it("draws the requested count from a deck without overlap on consecutive calls", () => {
    const deck = Array.from({ length: 12 }, (_, i) => ({
      id: `item-${i}`,
      val: i,
    }));
    const first = drawNonRepeatingDeck("test-deck-unique", deck, 6);
    const second = drawNonRepeatingDeck("test-deck-unique", deck, 6);
    assert.equal(first.length, 6);
    assert.equal(second.length, 6);
    assert.equal(new Set(first.map((x) => x.id)).size, 6);
    assert.equal(new Set(second.map((x) => x.id)).size, 6);
    const firstIds = new Set(first.map((x) => x.id));
    for (const item of second) {
      assert.ok(!firstIds.has(item.id), `Unexpected repeated item: ${item.id}`);
    }
  });

  it("expands CODE_BREAKER_BANK to 28+ unique logic questions", () => {
    const src = fs.readFileSync(
      path.join(process.cwd(), "lib", "game", "subject-banks.ts"),
      "utf8",
    );
    const ids = Array.from(src.matchAll(/id:\s*"(cb-\d+)"/g), (m) => m[1]);
    assert.ok(ids.length >= 28, `Expected at least 28 cb-* questions, got ${ids.length}`);
    assert.equal(new Set(ids).size, ids.length, "Duplicate cb-* question IDs found");
  });

  it("avoids repeating procedural signatures in generateUnique", () => {
    let counter = 0;
    const seen = new Set<string>();
    for (let i = 0; i < 8; i += 1) {
      const value = generateUnique(
        "test-gen-unique",
        () => {
          counter += 1;
          return { sig: `v-${counter % 10}` };
        },
        (x) => x.sig,
      );
      assert.ok(!seen.has(value.sig), `Repeated generated signature: ${value.sig}`);
      seen.add(value.sig);
    }
  });
});

describe("soundFX SSR safety", () => {
  it("toggles mute cleanly and no-ops all SFX & race audio methods without window", () => {
    const initial = soundFX.isMuted();
    soundFX.setMuted(true);
    assert.equal(soundFX.isMuted(), true);
    soundFX.setMuted(false);
    assert.equal(soundFX.isMuted(), false);
    assert.doesNotThrow(() => {
      soundFX.playCorrectBoost(2);
      soundFX.playWrongStumble();
      soundFX.playLaneShift();
      soundFX.playSoftTick();
      soundFX.playVictoryFanfare(true);
      soundFX.startRaceAudio("racing");
      soundFX.startRaceAudio("bike");
      soundFX.startRaceAudio("sprinting");
      soundFX.updateRaceTelemetry(165, true);
      soundFX.pauseRaceAudio();
      soundFX.resumeRaceAudio();
      soundFX.stopRaceAudio();
    });
    soundFX.setMuted(initial);
  });
});

describe("3D racing overhaul safeguards", () => {
  it("implements boost pads, slipstream drafting, AI weaving, and sport-aware speed formatting", () => {
    const rulesSrc = fs.readFileSync(
      path.join(process.cwd(), "lib", "game", "rules.ts"),
      "utf8",
    );
    assert.match(rulesSrc, /export interface BoostPad\b/);
    assert.match(rulesSrc, /export function computeBoostPads\(/);
    assert.match(rulesSrc, /export function formatDisciplineSpeed\(/);
    assert.match(rulesSrc, /isDrafting:\s*boolean/);
    assert.match(rulesSrc, /triggeredPadIds:\s*string\[\]/);
    assert.match(rulesSrc, /humanHitBoostPad:\s*boolean/);
    assert.match(rulesSrc, /unitLabel:\s*"m\/s"/);
    assert.match(rulesSrc, /boostPads:\s*computeBoostPads\(/);
  });

  it("protects shared GLB materials from disposal and supports Mondo track & replay smoothing", () => {
    const modelsSrc = fs.readFileSync(
      path.join(process.cwd(), "lib", "game", "race-models.ts"),
      "utf8",
    );
    assert.match(modelsSrc, /sharedAsset:\s*true/);

    const viewportSrc = fs.readFileSync(
      path.join(process.cwd(), "components", "games", "ThreeRaceViewport.tsx"),
      "utf8",
    );
    assert.match(viewportSrc, /m\.userData\?\.sharedAsset/);
    assert.match(viewportSrc, /mesh\.material\.userData\?\.sharedAsset/);
    assert.match(viewportSrc, /#B84A35/);
    assert.match(viewportSrc, /createBoostPadTexture/);
    assert.match(viewportSrc, /if \(isReplayMode\)/);
  });

  it("wires randomized solo seed, launch countdown, answer lock, and 44px replay controls", () => {
    const arenaSrc = fs.readFileSync(
      path.join(process.cwd(), "components", "games", "ThreeTournamentArena.tsx"),
      "utf8",
    );
    assert.match(arenaSrc, /Math\.floor\(Math\.random\(\) \* 900_000\)/);
    assert.match(arenaSrc, /startLaunchCountdown/);
    assert.match(arenaSrc, /answerLockTimerRef/);
    assert.match(arenaSrc, /boostPads=\{matchUi\.boostPads\}/);

    const replayDockSrc = fs.readFileSync(
      path.join(process.cwd(), "components", "games", "ArenaReplayDock.tsx"),
      "utf8",
    );
    assert.match(replayDockSrc, /activeEvent\.type === "boost"/);
    assert.match(replayDockSrc, /min-h-\[44px\] min-w-\[44px\]/);
  });
});
