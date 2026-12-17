import { test } from "node:test";
import assert from "node:assert/strict";
import { maxScore, pinsLeft, sheet } from "./bowling.ts";

test("empty game has 10 blank frames, max score 300, and 10 pins left", () => {
  const frames = sheet([]);
  assert.equal(frames.length, 10);
  assert.equal(
    frames.every((f) => f.marks.length === 0 && f.total === null),
    true,
  );
  assert.equal(maxScore([]), 300);
  assert.equal(pinsLeft([]), 10);
});

test("single roll in frame 1 shows one mark and unresolved total", () => {
  const frames = sheet([5]);
  assert.deepEqual(frames[0], { marks: ["5"], total: null });
  assert.equal(frames[1]?.marks.length, 0);
  assert.equal(pinsLeft([5]), 5);
  assert.equal(maxScore([5]), 290);
});

test("gutter roll followed by single roll", () => {
  const frames = sheet([0]);
  assert.deepEqual(frames[0], { marks: ["0"], total: null });
  assert.equal(pinsLeft([0]), 10);
  assert.equal(maxScore([0]), 290);
});

test("open frame resolves total immediately", () => {
  const frames = sheet([4, 5]);
  assert.deepEqual(frames[0], { marks: ["4", "5"], total: 9 });
  assert.equal(pinsLeft([4, 5]), 10);
  assert.equal(maxScore([4, 5]), 279);
});

test("gutter open frame 0 and 0", () => {
  const frames = sheet([0, 0]);
  assert.deepEqual(frames[0], { marks: ["0", "0"], total: 0 });
  assert.equal(pinsLeft([0, 0]), 10);
  assert.equal(maxScore([0, 0]), 270);
});

test("spare shows slash and waits for next roll before resolving total", () => {
  const unresolved = sheet([5, 5]);
  assert.deepEqual(unresolved[0], { marks: ["5", "/"], total: null });
  assert.equal(pinsLeft([5, 5]), 10);
  assert.equal(maxScore([5, 5]), 290);

  const resolved = sheet([5, 5, 3]);
  assert.deepEqual(resolved[0], { marks: ["5", "/"], total: 13 });
  assert.deepEqual(resolved[1], { marks: ["3"], total: null });
});

test("0 followed by 10 is a spare, not a strike", () => {
  const frames = sheet([0, 10]);
  assert.deepEqual(frames[0], { marks: ["0", "/"], total: null });
  assert.equal(pinsLeft([0, 10]), 10);

  const resolved = sheet([0, 10, 7]);
  assert.deepEqual(resolved[0], { marks: ["0", "/"], total: 17 });
  assert.deepEqual(resolved[1], { marks: ["7"], total: null });
});

test("single strike waits for two bonus rolls", () => {
  assert.deepEqual(sheet([10])[0], { marks: ["X"], total: null });
  assert.deepEqual(sheet([10, 4])[0], { marks: ["X"], total: null });

  const resolved = sheet([10, 4, 3]);
  assert.deepEqual(resolved[0], { marks: ["X"], total: 17 });
  assert.deepEqual(resolved[1], { marks: ["4", "3"], total: 24 });
});

test("consecutive strikes accumulate bonuses across frames", () => {
  const twoStrikes = sheet([10, 10]);
  assert.deepEqual(twoStrikes[0], { marks: ["X"], total: null });
  assert.deepEqual(twoStrikes[1], { marks: ["X"], total: null });

  const threeStrikes = sheet([10, 10, 10]);
  assert.deepEqual(threeStrikes[0], { marks: ["X"], total: 30 });
  assert.deepEqual(threeStrikes[1], { marks: ["X"], total: null });
  assert.deepEqual(threeStrikes[2], { marks: ["X"], total: null });

  const afterTurkey = sheet([10, 10, 10, 4, 2]);
  assert.deepEqual(afterTurkey[0], { marks: ["X"], total: 30 });
  assert.deepEqual(afterTurkey[1], { marks: ["X"], total: 54 });
  assert.deepEqual(afterTurkey[2], { marks: ["X"], total: 70 });
  assert.deepEqual(afterTurkey[3], { marks: ["4", "2"], total: 76 });
});

test("10th frame open ends game after 2 rolls", () => {
  const prefix = Array<number>(18).fill(0);
  const rolls = [...prefix, 4, 5];
  const frames = sheet(rolls);

  assert.deepEqual(frames[9], { marks: ["4", "5"], total: 9 });
  assert.equal(pinsLeft(rolls), null);
  assert.equal(maxScore(rolls), 9);
});

test("10th frame spare grants 1 bonus roll", () => {
  const prefix = Array<number>(18).fill(0);

  const afterSpare = [...prefix, 4, 6];
  assert.deepEqual(sheet(afterSpare)[9], { marks: ["4", "/"], total: null });
  assert.equal(pinsLeft(afterSpare), 10);
  assert.equal(maxScore(afterSpare), 20);

  const withStrikeBonus = [...prefix, 4, 6, 10];
  assert.deepEqual(sheet(withStrikeBonus)[9], {
    marks: ["4", "/", "X"],
    total: 20,
  });
  assert.equal(pinsLeft(withStrikeBonus), null);
  assert.equal(maxScore(withStrikeBonus), 20);

  const withGutterBonus = [...prefix, 4, 6, 0];
  assert.deepEqual(sheet(withGutterBonus)[9], {
    marks: ["4", "/", "0"],
    total: 10,
  });
  assert.equal(pinsLeft(withGutterBonus), null);

  const gutterSpareBonus = [...prefix, 0, 10, 5];
  assert.deepEqual(sheet(gutterSpareBonus)[9], {
    marks: ["0", "/", "5"],
    total: 15,
  });
  assert.equal(pinsLeft(gutterSpareBonus), null);
});

test("10th frame strike grants 2 bonus rolls", () => {
  const prefix = Array<number>(18).fill(0);

  const oneStrike = [...prefix, 10];
  assert.deepEqual(sheet(oneStrike)[9], { marks: ["X"], total: null });
  assert.equal(pinsLeft(oneStrike), 10);
  assert.equal(maxScore(oneStrike), 30);

  const twoStrikes = [...prefix, 10, 10];
  assert.deepEqual(sheet(twoStrikes)[9], { marks: ["X", "X"], total: null });
  assert.equal(pinsLeft(twoStrikes), 10);
  assert.equal(maxScore(twoStrikes), 30);

  const twoStrikesAndFive = [...prefix, 10, 10, 5];
  assert.deepEqual(sheet(twoStrikesAndFive)[9], {
    marks: ["X", "X", "5"],
    total: 25,
  });
  assert.equal(pinsLeft(twoStrikesAndFive), null);

  const strikeThenOpen = [...prefix, 10, 3];
  assert.deepEqual(sheet(strikeThenOpen)[9], { marks: ["X", "3"], total: null });
  assert.equal(pinsLeft(strikeThenOpen), 7);
  assert.equal(maxScore(strikeThenOpen), 20);

  const strikeThenOpenDone = [...prefix, 10, 3, 4];
  assert.deepEqual(sheet(strikeThenOpenDone)[9], {
    marks: ["X", "3", "4"],
    total: 17,
  });
  assert.equal(pinsLeft(strikeThenOpenDone), null);

  const strikeThenSpare = [...prefix, 10, 4, 6];
  assert.deepEqual(sheet(strikeThenSpare)[9], {
    marks: ["X", "4", "/"],
    total: 20,
  });
  assert.equal(pinsLeft(strikeThenSpare), null);

  const strikeThenGutterSpare = [...prefix, 10, 0, 10];
  assert.deepEqual(sheet(strikeThenGutterSpare)[9], {
    marks: ["X", "0", "/"],
    total: 20,
  });
  assert.equal(pinsLeft(strikeThenGutterSpare), null);
});

test("perfect game has 12 strikes and score 300", () => {
  const rolls = Array<number>(12).fill(10);
  const frames = sheet(rolls);

  assert.deepEqual(
    frames.map((f) => f.total),
    [30, 60, 90, 120, 150, 180, 210, 240, 270, 300],
  );
  assert.deepEqual(frames[9]?.marks, ["X", "X", "X"]);
  assert.equal(pinsLeft(rolls), null);
  assert.equal(maxScore(rolls), 300);
});

test("all spares game has 21 fives and score 150", () => {
  const rolls = Array<number>(21).fill(5);
  const frames = sheet(rolls);

  assert.deepEqual(
    frames.map((f) => f.total),
    [15, 30, 45, 60, 75, 90, 105, 120, 135, 150],
  );
  assert.deepEqual(frames[9]?.marks, ["5", "/", "5"]);
  assert.equal(pinsLeft(rolls), null);
  assert.equal(maxScore(rolls), 150);
});

test("gutter game has 20 zeros and score 0", () => {
  const rolls = Array<number>(20).fill(0);
  const frames = sheet(rolls);

  assert.deepEqual(
    frames.map((f) => f.total),
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  );
  assert.equal(pinsLeft(rolls), null);
  assert.equal(maxScore(rolls), 0);
});

test("sample game 1 from the assignment", () => {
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
  assert.equal(pinsLeft(game1), 10);
});

test("throws on invalid rolls or rolls past end of game", () => {
  assert.throws(() => sheet([-1]));
  assert.throws(() => sheet([11]));
  assert.throws(() => sheet([6, 5]));

  const prefix = Array<number>(18).fill(0);
  assert.throws(() => sheet([...prefix, 10, 4, 7]));
  assert.throws(() => sheet([...prefix, 4, 5, 1]));
  assert.throws(() => sheet([...prefix, 10, 10, 10, 1]));
});