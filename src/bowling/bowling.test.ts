import { test } from "node:test";
import assert from "node:assert/strict";
import {
  BowlingGame,
  maxScore,
  pinsLeft,
  sheet,
  type Roll,
} from "./bowling.ts";

test("gutter game", () => {
  const game = new BowlingGame();
  game.rollMany(Array<Roll>(20).fill(0));
  assert.equal(game.score(), 0);
  assert.equal(game.isComplete(), true);
});

test("all ones", () => {
  const game = new BowlingGame();
  game.rollMany(Array<Roll>(20).fill(1));
  assert.equal(game.score(), 20);
  assert.equal(game.frames().length, 10);
});

test("spare", () => {
  const game = new BowlingGame();
  game.roll(5).roll(5).roll(3);
  game.rollMany(Array<Roll>(17).fill(0));

  assert.equal(game.score(), 16);
  assert.deepEqual(game.frames()[0], { kind: "spare", first: 5, second: 5 });
  assert.deepEqual(game.frames()[1], { kind: "open", first: 3, second: 0 });
});

test("strike", () => {
  const game = new BowlingGame();
  game.roll(10).roll(3).roll(4);
  game.rollMany(Array<Roll>(16).fill(0));

  assert.equal(game.score(), 24);
  assert.deepEqual(game.frames()[0], { kind: "strike" });
  assert.equal(game.frameScores()[0], 17);
});

test("perfect game", () => {
  const game = new BowlingGame();
  game.rollMany(Array<Roll>(12).fill(10));

  assert.equal(game.score(), 300);
  assert.equal(game.isComplete(), true);
  assert.deepEqual(game.frames()[9], { kind: "tenth", rolls: [10, 10, 10] });
});

test("all spares", () => {
  const game = new BowlingGame();
  game.rollMany(Array<Roll>(21).fill(5));

  assert.equal(game.score(), 150);
  assert.equal(game.isComplete(), true);
  assert.deepEqual(game.frames()[9], { kind: "tenth", rolls: [5, 5, 5] });
});

test("incomplete frames", () => {
  const game = new BowlingGame();
  game.roll(10).roll(4);

  assert.equal(game.score(), 0);
  assert.deepEqual(game.frameScores(), []);
  assert.equal(game.isComplete(), false);

  game.roll(2);
  assert.equal(game.score(), 22);
  assert.deepEqual(game.frameScores(), [16, 6]);
});

test("game already complete", () => {
  const finished = new BowlingGame();
  finished.rollMany(Array<Roll>(20).fill(0));
  assert.throws(() => finished.roll(0), /Game is already complete/);
});

test("1. no rolls: ten frames, no marks, no totals", () => {
  const frames = sheet([]);
  assert.equal(frames.length, 10);
  assert.equal(
    frames.every((f) => f.marks.length === 0 && f.total === null),
    true,
  );
});

test("2. single roll of 5: one mark, unresolved total", () => {
  const frames = sheet([5]);
  assert.deepEqual(frames[0], { marks: ["5"], total: null });
});

test("3. open, spare, and strike marks", () => {
  const frames = sheet([4, 5, 5, 5, 10]);
  assert.deepEqual(frames[0]?.marks, ["4", "5"]);
  assert.deepEqual(frames[1]?.marks, ["5", "/"]);
  assert.deepEqual(frames[2]?.marks, ["X"]);
});

test("4. 0, 10 is a spare (0 /), not a strike", () => {
  const frames = sheet([0, 10]);
  assert.deepEqual(frames[0]?.marks, ["0", "/"]);
});

test("5. 10th frame combinations", () => {
  const prefix = Array<number>(18).fill(0);
  assert.deepEqual(sheet([...prefix, 10, 10, 5])[9]?.marks, ["X", "X", "5"]);
  assert.deepEqual(sheet([...prefix, 4, 6, 10])[9]?.marks, ["4", "/", "X"]);
  assert.deepEqual(sheet([...prefix, 10, 4, 6])[9]?.marks, ["X", "4", "/"]);
});

test("6. game 1 from the picture", () => {
  const game1 = [5, 5, 4, 5, 8, 2, 10, 0, 10, 10, 6, 2, 10, 4, 6, 10, 10];
  const frames = sheet(game1);

  assert.deepEqual(
    frames.map((f) => f.marks),
    [
      ["5", "/"],
      ["4", "5"],
      ["8", "/"],
      ["X"],
      ["0", "/"],
      ["X"],
      ["6", "2"],
      ["X"],
      ["4", "/"],
      ["X", "X"],
    ],
  );

  assert.deepEqual(
    frames.map((f) => f.total),
    [14, 23, 43, 63, 83, 101, 109, 129, 149, null],
  );
  assert.equal(maxScore(game1), 179);
});

test("7. maxScore of empty game is 300, finished game is final score", () => {
  assert.equal(maxScore([]), 300);
  assert.equal(maxScore(Array<number>(12).fill(10)), 300);
  assert.equal(maxScore(Array<number>(20).fill(4)), 80);
});

test("8. pinsLeft tracks standing pins and returns null when finished", () => {
  assert.equal(pinsLeft([4]), 6);
  assert.equal(pinsLeft([4, 6]), 10);
  assert.equal(pinsLeft(Array<number>(20).fill(0)), null);
  assert.equal(pinsLeft(Array<number>(12).fill(10)), null);
});

test ("Error handling", () => {
  assert.throws(() => pinsLeft([11]), /Invalid roll/);
  assert.throws(() => pinsLeft([-1]), /Invalid roll/);

  const bowlingGame : BowlingGame = new BowlingGame();
  bowlingGame.rollMany([10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10]);
  assert.throws(() => bowlingGame.roll(10), /Game is already complete/);
  const bowlingGame2 : BowlingGame = new BowlingGame();
  assert.throws(() => bowlingGame2.roll(5).roll(6), /Invalid frame total/);
  const bowlingGame3 : BowlingGame = new BowlingGame();
  assert.throws(() => bowlingGame3.rollMany([10, 10, 10, 10, 10, 10, 10, 10, 10, 5]).roll(6), /Invalid 10th frame total/);
  const bowlingGame4 : BowlingGame = new BowlingGame();
  assert.throws(() => bowlingGame4.rollMany([10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 5]).roll(6), /Invalid 10th frame bonus/);
});

function typeChecks() {
  const game = new BowlingGame();
  // @ts-expect-error this should be a number between 0 and 10
  game.roll(11);
  // @ts-expect-error this should be a number between 0 and 10
  game.roll(-1);
  // @ts-expect-error this should be a number between 0 and 10
  game.roll("X");
}