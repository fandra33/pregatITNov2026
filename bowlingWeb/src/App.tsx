import { useState } from "react";
import { pinsLeft } from "../../src/bowling/bowling.ts";
import { Scoresheet } from "./Scoresheet";
import "./App.css";

const PIN_BUTTONS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

export default function App() {
  const [rolls, setRolls] = useState<number[]>([]);

  const standing = pinsLeft(rolls);

  const handleRoll = (pins: number) => {
    if (standing !== null && pins <= standing) {
      setRolls([...rolls, pins]);
    }
  };

  const handleUndo = () => {
    setRolls(rolls.slice(0, -1));
  };

  const handleNewGame = () => {
    setRolls([]);
  };

  return (
    <main className="app">
      <h1>Bowling Scoresheet</h1>

      <Scoresheet lane={1} name="The cat" rolls={rolls} />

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
          <button
            type="button"
            disabled={rolls.length === 0}
            onClick={handleUndo}
          >
            Undo
          </button>
          <button type="button" onClick={handleNewGame}>
            New game
          </button>
        </div>
      </div>
    </main>
  );
}