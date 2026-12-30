import assert from "node:assert/strict";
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
  shuffleQuestionOptions,
} from "../lib/game/random-deck.ts";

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

  it("draws the requested count from a deck", () => {
    const deck = Array.from({ length: 12 }, (_, i) => ({
      id: `item-${i}`,
      val: i,
    }));
    const drawn = drawNonRepeatingDeck("test-deck", deck, 6);
    assert.equal(drawn.length, 6);
    assert.equal(new Set(drawn.map((x) => x.id)).size, 6);
  });
});
