import { maxScore, sheet } from "../../src/bowling/bowling";

type ScoresheetProps = {
  lane: number;
  name: string;
  rolls: number[];
  active?: boolean;
  isWinner?: boolean;
  onRemove?: () => void;
};

export function Scoresheet({
  lane,
  name,
  rolls,
  active = false,
  isWinner = false,
  onRemove,
}: ScoresheetProps) {
  const frames = sheet(rolls);
  const currentTotal =
    [...frames].reverse().find((f) => f.total !== null)?.total ?? 0;
  const max = maxScore(rolls);

  return (
    <div
      className={`scoresheet ${active ? "active" : ""} ${isWinner ? "winner" : ""}`}
    >
      <div className="player-info">
        <div className="player-header">
          <span className="lane">Lane {lane}</span>
          {onRemove && (
            <button
              type="button"
              className="remove-btn"
              onClick={onRemove}
              title="Sterge jucatorul"
            >
              ×
            </button>
          )}
        </div>
        <span className="name">{name}</span>
      </div>

      <div className="frames">
        {frames.map((frame, index) => {
          const isTenth = index === 9;
          const boxCount = isTenth ? 3 : 2;

          return (
            <div key={index} className={`frame ${isTenth ? "tenth" : ""}`}>
              <div className="frame-number">{index + 1}</div>
              <div className="marks">
                {Array.from({ length: boxCount }).map((_, boxIdx) => (
                  <span key={boxIdx} className="mark-box">
                    {frame.marks[boxIdx] ?? ""}
                  </span>
                ))}
              </div>
              <div className="frame-total">{frame.total ?? ""}</div>
            </div>
          );
        })}
      </div>

      <div className="summary">
        <div>Total: {currentTotal}</div>
        <div>Max: {max}</div>
      </div>
    </div>
  );
}