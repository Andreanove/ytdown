import React, { useEffect, useState } from "react";
import { formatTime, parseTimeInput } from "../utils/format";

interface ClipRangeControlProps {
  enabled: boolean;
  maxDurationSec: number;
  startSec: number;
  endSec: number;
  onChange: (startSec: number, endSec: number) => void;
}

export const ClipRangeControl: React.FC<ClipRangeControlProps> = ({
  enabled,
  maxDurationSec,
  startSec,
  endSec,
  onChange,
}) => {
  const safeMax = Math.max(10, Math.floor(maxDurationSec || 180));
  const [startText, setStartText] = useState(formatTime(startSec));
  const [endText, setEndText] = useState(formatTime(endSec));
  const [startInvalid, setStartInvalid] = useState(false);
  const [endInvalid, setEndInvalid] = useState(false);

  useEffect(() => {
    setStartText(formatTime(startSec));
    setEndText(formatTime(endSec));
    setStartInvalid(false);
    setEndInvalid(false);
  }, [startSec, endSec]);

  if (!enabled) return null;

  const commitStart = () => {
    const parsed = parseTimeInput(startText);
    if (parsed === null || parsed < 0 || parsed >= endSec) {
      setStartInvalid(true);
      return;
    }
    setStartInvalid(false);
    onChange(parsed, endSec);
  };

  const commitEnd = () => {
    const parsed = parseTimeInput(endText);
    if (parsed === null || parsed <= startSec || parsed > safeMax) {
      setEndInvalid(true);
      return;
    }
    setEndInvalid(false);
    onChange(startSec, parsed);
  };

  const leftPct = (startSec / safeMax) * 100;
  const rightPct = (endSec / safeMax) * 100;
  const clipDuration = Math.max(1, Math.round(endSec - startSec));

  return (
    <div className="clip-panel">
      <div className="clip-row-top">
        <div className="clip-time-pair">
          <div className="time-field">
            <label htmlFor="clipStartInput">Mulai</label>
            <input
              id="clipStartInput"
              type="text"
              className={`time-input${startInvalid ? " is-invalid" : ""}`}
              value={startText}
              onChange={(e) => setStartText(e.target.value)}
              onBlur={commitStart}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  commitStart();
                }
              }}
              placeholder="0:00"
            />
          </div>
          <span className="time-dash">—</span>
          <div className="time-field">
            <label htmlFor="clipEndInput">Selesai</label>
            <input
              id="clipEndInput"
              type="text"
              className={`time-input${endInvalid ? " is-invalid" : ""}`}
              value={endText}
              onChange={(e) => setEndText(e.target.value)}
              onBlur={commitEnd}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  commitEnd();
                }
              }}
              placeholder="0:15"
            />
          </div>
        </div>
        <span className="clip-summary">{clipDuration} detik</span>
      </div>

      <div className="range-slider-wrap">
        <div className="range-track-bg" />
        <div
          className="range-track-fill"
          style={{
            left: `${leftPct}%`,
            width: `${Math.max(1, rightPct - leftPct)}%`,
          }}
        />
        <input
          type="range"
          min={0}
          max={safeMax}
          step={1}
          value={startSec}
          aria-label="Waktu mulai"
          onChange={(e) => {
            const val = Number(e.target.value);
            onChange(Math.min(val, endSec - 1), endSec);
          }}
        />
        <input
          type="range"
          min={0}
          max={safeMax}
          step={1}
          value={endSec}
          aria-label="Waktu selesai"
          onChange={(e) => {
            const val = Number(e.target.value);
            onChange(startSec, Math.max(val, startSec + 1));
          }}
        />
      </div>
    </div>
  );
};
