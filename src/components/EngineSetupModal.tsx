import React from "react";
import type { EngineSetupProgressEvent } from "../types";

interface EngineSetupModalProps {
  open: boolean;
  running: boolean;
  progress: EngineSetupProgressEvent | null;
  error: string | null;
  onStart: () => void;
  onClose: () => void;
}

export const EngineSetupModal: React.FC<EngineSetupModalProps> = ({
  open,
  running,
  progress,
  error,
  onStart,
  onClose,
}) => {
  if (!open) return null;

  const pct = Math.round(progress?.percent ?? 0);
  const label = progress?.step || "Preparing yt-dlp.exe & ffmpeg.exe...";

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="setupTitle">
      <div className="setup-card">
        <h3 id="setupTitle">Setting Up Engines</h3>
        <p className="setup-desc">
          Downloading <code>yt-dlp.exe</code> &amp; <code>ffmpeg.exe</code> to the app folder (one-time setup, no flashing terminals).
        </p>

        {error && <p className="setup-error">{error}</p>}

        <div className="setup-progress-wrap">
          <div className="setup-step-row">
            <span>{label}</span>
            <span>{pct}%</span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${pct}%` }} />
          </div>
        </div>

        <div className="setup-actions">
          {!running && (
            <button type="button" className="quiet-btn is-strong" onClick={onStart}>
              {error ? "Retry" : "Start Setup"}
            </button>
          )}
          {!running && (
            <button type="button" className="quiet-btn" onClick={onClose}>
              Later
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
