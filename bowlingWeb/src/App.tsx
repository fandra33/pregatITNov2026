import { useEffect, useMemo, useReducer, useState, type FormEvent } from "react";
import { maxScore, pinsLeft, sheet } from "../../src/bowling/bowling";
import { Scoresheet } from "./Scoresheet";
import "./App.css";

type Player = {
  id: number;
  name: string;
  rolls: number[];
};

type Action =
  | { type: "ADD_PLAYER"; payload: Player }
  | { type: "REMOVE_PLAYER"; payload: number }
  | { type: "ROLL"; payload: { activeIdx: number; pins: number } }
  | { type: "UNDO"; payload: number }
  | { type: "NEW_GAME" };

const PIN_BUTTONS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

function currentTotal(rolls: number[]): number {
  const frames = sheet(rolls);
  return [...frames].reverse().find((f) => f.total !== null)?.total ?? 0;
}

function framesStarted(rolls: number[]): number {
  const frames = sheet(rolls);
  return frames.filter((f) => f.marks.length > 0).length;
}

function getActivePlayerIndex(players: Player[]): number | null {
  let bestIdx: number | null = null;
  let lowestTurn = Infinity;

  players.forEach((player, idx) => {
    if (pinsLeft(player.rolls) === null) return;

    const frames = sheet(player.rolls);
    const started = framesStarted(player.rolls);
    const lastStarted = started > 0 ? frames[started - 1] : undefined;

    const midFrame =
      started > 0 &&
      started < 10 &&
      lastStarted?.marks.length === 1 &&
      lastStarted.marks[0] !== "X";

    const turnOrder = midFrame ? started - 0.5 : started;

    if (turnOrder < lowestTurn) {
      lowestTurn = turnOrder;
      bestIdx = idx;
    }
  });

  return bestIdx;
}

function getLastPlayedPlayerIndex(players: Player[]): number | null {
  let undoIdx: number | null = null;
  let highestProgress = -1;

  players.forEach((player, idx) => {
    if (player.rolls.length === 0) return;

    const frames = sheet(player.rolls);
    const started = framesStarted(player.rolls);
    const lastStarted = frames[started - 1];

    const midFrame =
      started < 10 &&
      lastStarted?.marks.length === 1 &&
      lastStarted.marks[0] !== "X";

    const progress = midFrame ? started - 0.5 : started;

    if (progress >= highestProgress) {
      highestProgress = progress;
      undoIdx = idx;
    }
  });

  return undoIdx;
}

function reducer(players: Player[], action: Action): Player[] {
  switch (action.type) {
    case "ADD_PLAYER":
      return [...players, action.payload];
    case "REMOVE_PLAYER":
      return players.filter((p) => p.id !== action.payload);
    case "ROLL": {
      const { activeIdx, pins } = action.payload;
      return players.map((p, idx) =>
        idx === activeIdx ? { ...p, rolls: [...p.rolls, pins] } : p,
      );
    }
    case "UNDO": {
      const undoIdx = action.payload;
      return players.map((p, idx) =>
        idx === undoIdx ? { ...p, rolls: p.rolls.slice(0, -1) } : p,
      );
    }
    case "NEW_GAME":
      return players.map((p) => ({ ...p, rolls: [] }));
    default:
      return players;
  }
}

export default function App() {
  const [players, dispatch] = useReducer(reducer, [
    { id: 1, name: "Tu", rolls: [] },
  ]);
  const [newName, setNewName] = useState("");
  const [winnerBanner, setWinnerBanner] = useState<string | null>(null);

  const activeIdx = useMemo(() => getActivePlayerIndex(players), [players]);
  const undoIdx = useMemo(() => getLastPlayedPlayerIndex(players), [players]);

  const activePlayer = useMemo(
    () => (activeIdx !== null ? players[activeIdx] : undefined),
    [activeIdx, players],
  );

  const standing = useMemo(
    () => (activePlayer ? pinsLeft(activePlayer.rolls) : null),
    [activePlayer],
  );

  const allFinished = useMemo(
    () => players.length > 0 && activeIdx === null,
    [players, activeIdx],
  );

  const leaderboard = useMemo(
    () =>
      [...players]
        .map((p) => ({
          ...p,
          total: currentTotal(p.rolls),
          max: maxScore(p.rolls),
          finished: pinsLeft(p.rolls) === null,
        }))
        .sort((a, b) => b.total - a.total || b.max - a.max),
    [players],
  );

  const topScore = useMemo(() => leaderboard[0]?.total ?? 0, [leaderboard]);

  const winners = useMemo(
    () =>
      allFinished ? leaderboard.filter((p) => p.total === topScore) : [],
    [allFinished, leaderboard, topScore],
  );

  const hasAnyRoll = useMemo(
    () => players.some((p) => p.rolls.length > 0),
    [players],
  );

  useEffect(() => {
    if (allFinished && winners.length > 0) {
      const message =
        winners.length === 1
          ? `Castigator: ${winners[0]!.name} cu ${topScore} puncte`
          : `Egalitate la ${topScore} puncte: ${winners.map((w) => w.name).join(", ")}`;
      setWinnerBanner(message);
      document.title = message;
    } else {
      setWinnerBanner(null);
      document.title = activePlayer
        ? `Bowling - Randul lui ${activePlayer.name} (Lider: ${topScore} pct)`
        : "Bowling Scoresheet";
    }
  }, [allFinished, winners, topScore, activePlayer]);

  function handleAddPlayer(e: FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;

    const newPlayer: Player = {
      id: players.length > 0 ? Math.max(...players.map((p) => p.id)) + 1 : 1,
      name: newName.trim(),
      rolls: [],
    };

    dispatch({ type: "ADD_PLAYER", payload: newPlayer });
    setNewName("");
  }

  function handleRemovePlayer(id: number) {
    dispatch({ type: "REMOVE_PLAYER", payload: id });
  }

  function handleRoll(pins: number) {
    if (activeIdx === null) return;
    dispatch({ type: "ROLL", payload: { activeIdx, pins } });
  }

  function handleUndo() {
    if (undoIdx === null) return;
    dispatch({ type: "UNDO", payload: undoIdx });
  }

  function handleNewGame() {
    dispatch({ type: "NEW_GAME" });
  }

  return (
    <main className="app">
      <h1>Bowling Scoresheet</h1>

      <form className="add-player" onSubmit={handleAddPlayer}>
        <input
          type="text"
          placeholder="Nume jucator nou..."
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
        />
        <button type="submit" disabled={!newName.trim()}>
          Adauga jucator
        </button>
      </form>

      {winnerBanner && <div className="winner-banner">{winnerBanner}</div>}

      {!allFinished && activePlayer && (
        <p className="turn-indicator">
          Urmeaza la aruncare: <strong>{activePlayer.name}</strong> (popice in
          picioare: {standing})
        </p>
      )}

      <div className="sheets-list">
        {players.map((player, idx) => (
          <Scoresheet
            key={player.id}
            lane={idx + 1}
            name={player.name}
            rolls={player.rolls}
            active={idx === activeIdx}
            isWinner={allFinished && winners.some((w) => w.id === player.id)}
            onRemove={
              players.length > 1
                ? () => handleRemovePlayer(player.id)
                : undefined
            }
          />
        ))}
      </div>

      <div className="controls">
        <div className="pin-buttons">
          {PIN_BUTTONS.map((pins) => (
            <button
              key={pins}
              type="button"
              disabled={standing === null || pins > standing}
              onClick={() => handleRoll(pins)}
            >
              {pins}
            </button>
          ))}
        </div>

        <div className="actions">
          <button type="button" disabled={!hasAnyRoll} onClick={handleUndo}>
            Undo
          </button>
          <button type="button" onClick={handleNewGame}>
            New game
          </button>
        </div>
      </div>

      {players.length > 1 && (
        <section className="leaderboard">
          <h2>Clasament live</h2>
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Jucator</th>
                <th>Scor curent</th>
                <th>Scor maxim posibil</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {leaderboard.map((p, rank) => (
                <tr
                  key={p.id}
                  className={
                    allFinished && p.total === topScore ? "winner-row" : ""
                  }
                >
                  <td>{rank + 1}</td>
                  <td>{p.name}</td>
                  <td>
                    <strong>{p.total}</strong>
                  </td>
                  <td>{p.max}</td>
                  <td>{p.finished ? "Terminat" : "In joc"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </main>
  );
}