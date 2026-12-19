'use client';

import React, { useState } from 'react';

/**
 * In-place two-step delete confirmation control that avoids native browser dialogs.
 */
export default function InlineDeleteButton({ onConfirm, busy = false, label = 'Delete' }) {
  const [confirming, setConfirming] = useState(false);

  if (confirming && !busy) {
    return (
      <span className="inline-flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => {
            setConfirming(false);
            onConfirm?.();
          }}
          className="px-2.5 py-0.5 rounded-full bg-red-600 hover:bg-red-700 text-white text-[10.5px] font-semibold uppercase tracking-[0.1em] transition-colors cursor-pointer"
        >
          Confirm
        </button>
        <button
          type="button"
          onClick={() => setConfirming(false)}
          className="text-[10.5px] uppercase tracking-[0.1em] text-muted hover:text-ink cursor-pointer"
        >
          Cancel
        </button>
      </span>
    );
  }

  return (
    <button
      type="button"
      disabled={busy}
      onClick={() => setConfirming(true)}
      className="text-[11px] uppercase tracking-[0.12em] text-red-600 hover:underline disabled:opacity-50 cursor-pointer"
    >
      {busy ? '...' : label}
    </button>
  );
}
