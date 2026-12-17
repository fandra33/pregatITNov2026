import { useEffect, useMemo, useReducer, type FormEvent } from "react";
import { maxScore, pinsLeft, sheet } from "../../src/bowling/bowling";
import { Scoresheet } from "./Scoresheet";
import "./App.css";

class Player {
  readonly id: number;
  readonly name: string;
  readonly rolls: number[];

  constructor(id: number, name: string, rolls: number[] = []) {
    this.id = id;
    this.name = name;
    this.rolls = rolls;
  }

  get total(): number {
    const frames = sheet(this.rolls);
    return [...frames].reverse().find((f) => f.total !== null)?.total ?? 0;
  }

  get max(): number {
    return maxScore(this.rolls);
  }

  get standing(): number | null {
    return pinsLeft(this.rolls);
  }

  get finished(): boolean {
    return this.standing === null;
  }

  get framesStarted(): number {
    return sheet(this.rolls).filter((f) => f.marks.length > 0).length;
  }

  get midFrame(): boolean {
    const frames = sheet(this.rolls);
    const started = this.framesStarted;
    const lastStarted = started > 0 ? frames[started - 1] : undefined;
    return (
      started > 0 &&
      started < 10 &&
      lastStarted?.marks.length === 1 &&
      lastStarted.marks[0] !== "X"
    );
  }

  addRoll(pins: number): Player {
    return new Player(this.id, this.name, [...this.rolls, pins]);
  }

  undoRoll(): Player {
    return new Player(this.id, this.name, this.rolls.slice(0, -1));
  }

  reset(): Player {
    return new Player(this.id, this.name, []);
  }
}

type GameState = {
  players: Player[];
  newName: string;
  winnerBanner: string | null;
};

type Action =
  | { type: "SET_NEW_NAME"; payload: string }
  | { type: "ADD_PLAYER" }
  | { type: "REMOVE_PLAYER"; payload: number }
  | { type: "ROLL"; payload: { activeIdx: number; pins: number } }
  | { type: "UNDO"; payload: number }
  | { type: "NEW_GAME" };

const PIN_BUTTONS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

function getActivePlayerIndex(players: Player[]): number | null {
  let bestIdx: number | null = null;
  let lowestTurn = Infinity;

  players.forEach((player, idx) => {
    if (player.finished) return;

    const turnOrder = player.midFrame
      ? player.framesStarted - 0.5
      : player.framesStarted;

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

    const progress = player.midFrame
      ? player.framesStarted - 0.5
      : player.framesStarted;

    if (progress >= highestProgress) {
      highestProgress = progress;
      undoIdx = idx;
    }
  });

  return undoIdx;
}

function computeWinnerBanner(players: Player[]): string | null {
  if (players.length === 0 || getActivePlayerIndex(players) !== null) {
    return null;
  }

  const sorted = [...players].sort((a, b) => b.total - a.total || b.max - a.max);
  const topScore = sorted[0]?.total ?? 0;
  const winners = sorted.filter((p) => p.total === topScore);

  if (winners.length === 0) return null;

  return winners.length === 1
    ? `Castigator: ${winners[0]!.name} cu ${topScore} puncte`
    : `Egalitate la ${topScore} puncte: ${winners.map((w) => w.name).join(", ")}`;
}

function reducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case "SET_NEW_NAME":
      return { ...state, newName: action.payload };
    case "ADD_PLAYER": {
      const trimmed = state.newName.trim();
      if (!trimmed) return state;

      const nextId =
        state.players.length > 0
          ? Math.max(...state.players.map((p) => p.id)) + 1
          : 1;
      const players = [...state.players, new Player(nextId, trimmed)];

      return {
        players,
        newName: "",
        winnerBanner: computeWinnerBanner(players),
      };
    }
    case "REMOVE_PLAYER": {
      const players = state.players.filter((p) => p.id !== action.payload);
      return {
        ...state,
        players,
        winnerBanner: computeWinnerBanner(players),
      };
    }
    case "ROLL": {
      const { activeIdx, pins } = action.payload;
      const players = state.players.map((p, idx) =>
        idx === activeIdx ? p.addRoll(pins) : p,
      );
      return {
        ...state,
        players,
        winnerBanner: computeWinnerBanner(players),
      };
    }
    case "UNDO": {
      const undoIdx = action.payload;
      const players = state.players.map((p, idx) =>
        idx === undoIdx ? p.undoRoll() : p,
      );
      return {
        ...state,
        players,
        winnerBanner: computeWinnerBanner(players),
      };
    }
    case "NEW_GAME": {
      const players = state.players.map((p) => p.reset());
      return {
        ...state,
        players,
        winnerBanner: null,
      };
    }
    default:
      return state;
  }
}

const initialState: GameState = {
  players: [new Player(1, "Tu")],
  newName: "",
  winnerBanner: null,
};

export default function App() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const { players, newName, winnerBanner } = state;

  const activeIdx = useMemo(() => getActivePlayerIndex(players), [players]);
  const undoIdx = useMemo(() => getLastPlayedPlayerIndex(players), [players]);

  const activePlayer = useMemo(
    () => (activeIdx !== null ? players[activeIdx] : undefined),
    [activeIdx, players],
  );

  const standing = useMemo(
    () => (activePlayer ? activePlayer.standing : null),
    [activePlayer],
  );

  const allFinished = useMemo(
    () => players.length > 0 && activeIdx === null,
    [players, activeIdx],
  );

  const leaderboard = useMemo(
    () => [...players].sort((a, b) => b.total - a.total || b.max - a.max),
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
    if (winnerBanner) {
      document.title = winnerBanner;
    } else {
      document.title = activePlayer
        ? `Bowling - Randul lui ${activePlayer.name} (Lider: ${topScore} pct)`
        : "Bowling Scoresheet";
    }
  }, [winnerBanner, activePlayer, topScore]);

  function handleAddPlayer(e: FormEvent) {
    e.preventDefault();
    dispatch({ type: "ADD_PLAYER" });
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
          onChange={(e) =>
            dispatch({ type: "SET_NEW_NAME", payload: e.target.value })
          }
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