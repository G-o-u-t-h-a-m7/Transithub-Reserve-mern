import { useState } from "react";
import { Disc } from "lucide-react";

const SeatMatrix = ({
  rows = 10,
  cols = 4,
  layoutType = "2+2",
  seatCapacity = 40,
  busType = "AC",
  title,
}) => {
  const safeRows = Math.min(Math.max(Number(rows) || 1, 1), 15);
  const safeCols = Math.min(Math.max(Number(cols) || 1, 1), 6);
  const capacity = Math.max(Number(seatCapacity) || 1, 1);
  const leftSplit = layoutType === "1+1" ? 1 : 2;
  const isSleeper = busType === "Sleeper";
  const [selectedSeat, setSelectedSeat] = useState(null);

  const getSeatPositionLabel = (colIndex) => {
    if (colIndex === 0 || colIndex === safeCols - 1) return "Window";
    return "Aisle";
  };

  return (
    <div className="rounded-2xl border border-[rgba(29,26,28,0.1)] bg-[#fdf6f1] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[rgba(29,26,28,0.08)] pb-3">
        <div>
          <p className="eyebrow">Read-only cabin inspection</p>
          <h4 className="mt-1 font-display text-lg text-[#1d1a1c]">
            {title || `Coach Floorplan (${layoutType})`}
          </h4>
        </div>
        <span className="mono-data rounded-full border border-[rgba(29,26,28,0.12)] bg-white px-3 py-1 text-xs text-[#5c5156]">
          {safeRows} rows × {safeCols} cols · {capacity} {isSleeper ? "berths" : "seats"}
        </span>
      </div>

      {/* Front Driver Bulkhead */}
      <div className="mt-4 flex items-center justify-between rounded-xl border border-[rgba(29,26,28,0.08)] bg-white/80 px-3.5 py-2 text-xs text-[#5c5156]">
        <span className="mono-data text-[10px] uppercase tracking-wider text-[#8a7f83]">
          Front Cabin · Entry Door
        </span>
        <span className="inline-flex items-center gap-1.5 font-medium text-[#1d1a1c]">
          <Disc size={14} className="text-[#f39419]" aria-hidden="true" />
          Driver
        </span>
      </div>

      {/* Seat / Berth Grid */}
      <div className="mt-3 space-y-2 overflow-x-auto pb-1">
        {Array.from({ length: safeRows }).map((_, rowIndex) => (
          <div key={rowIndex} className="flex items-center gap-1.5">
            <span className="mono-data w-7 shrink-0 text-[10px] text-[#8a7f83]">
              R{rowIndex + 1}
            </span>
            {Array.from({ length: safeCols }).map((__, colIndex) => {
              const seatNumber = rowIndex * safeCols + colIndex + 1;
              const isOverCapacity = seatNumber > capacity;
              const isPressed = selectedSeat?.seatNumber === seatNumber;
              return (
                <span key={colIndex} className="contents">
                  {colIndex === leftSplit && <span className="w-4 shrink-0" />}
                  {isOverCapacity ? (
                    <span
                      aria-hidden="true"
                      className={`inline-flex items-center justify-center rounded-lg border border-dashed border-[rgba(29,26,28,0.12)] text-[10px] text-[#8a7f83]/60 ${
                        isSleeper ? "h-10 w-9" : "h-8 w-9"
                      }`}
                    >
                      —
                    </span>
                  ) : (
                    <button
                      type="button"
                      aria-pressed={isPressed}
                      onClick={() =>
                        setSelectedSeat(
                          isPressed
                            ? null
                            : {
                                seatNumber,
                                row: rowIndex + 1,
                                col: colIndex + 1,
                                side: getSeatPositionLabel(colIndex),
                              }
                        )
                      }
                      className={`coach-seat mono-data inline-flex items-center justify-center rounded-lg border text-[11px] font-semibold ${
                        isSleeper ? "h-10 w-9" : "h-8 w-9"
                      }`}
                    >
                      {seatNumber}
                    </button>
                  )}
                </span>
              );
            })}
          </div>
        ))}
      </div>

      {/* Interactive Coordinate Readout */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[rgba(29,26,28,0.08)] pt-3 text-xs text-[#5c5156]">
        {selectedSeat ? (
          <span>
            Inspecting{" "}
            <strong className="mono-data text-[#1d1a1c]">
              {isSleeper ? "Berth" : "Seat"} #{selectedSeat.seatNumber}
            </strong>{" "}
            · Row {selectedSeat.row}, Col {selectedSeat.col} ({selectedSeat.side})
          </span>
        ) : (
          <span>Select any {isSleeper ? "berth" : "seat"} to inspect its coordinates.</span>
        )}
        <span className="mono-data text-[10px] uppercase tracking-wider text-[#8a7f83]">
          Milestone 01 · Layout Preview
        </span>
      </div>
    </div>
  );
};

export default SeatMatrix;
