import { useRef, useState, type ReactNode } from 'react';
import type { RatingScaleEntry } from '../types';
import { ratingColor } from '../lib/ratingColors';

interface SwipeRateRowProps {
  ratingScale: RatingScaleEntry[];
  enabled: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRate: (label: string) => void;
  className?: string;
  children: ReactNode;
}

const BUTTON_WIDTH = 68;
const MAX_REVEAL = 340;
// Movement before a touch counts as a gesture, and how far a swipe has to
// travel (as a share of the reveal) to stick open.
const START_THRESHOLD = 8;

// A list row that slides left to reveal one colored button per rating option.
// Vertical drags are left to the browser (so the list still scrolls); only a
// mostly-horizontal drag moves the row.
export default function SwipeRateRow({
  ratingScale,
  enabled,
  open,
  onOpenChange,
  onRate,
  className = '',
  children,
}: SwipeRateRowProps) {
  const reveal = Math.min(ratingScale.length * BUTTON_WIDTH, MAX_REVEAL);
  const [offset, setOffset] = useState<number | null>(null); // px while dragging
  const gesture = useRef<{ x: number; y: number; base: number; mode: 'pending' | 'drag' } | null>(null);
  const justDragged = useRef(false);

  const resting = open ? -reveal : 0;
  const x = offset ?? resting;

  function handlePointerDown(e: React.PointerEvent) {
    if (!enabled || (e.pointerType === 'mouse' && e.button !== 0)) return;
    gesture.current = { x: e.clientX, y: e.clientY, base: resting, mode: 'pending' };
  }

  function handlePointerMove(e: React.PointerEvent) {
    const g = gesture.current;
    if (!g) return;
    const dx = e.clientX - g.x;
    const dy = e.clientY - g.y;
    if (g.mode === 'pending') {
      if (Math.abs(dy) > START_THRESHOLD && Math.abs(dy) > Math.abs(dx)) {
        gesture.current = null; // a scroll, not a swipe
        return;
      }
      if (Math.abs(dx) < START_THRESHOLD) return;
      g.mode = 'drag';
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    setOffset(Math.max(-reveal, Math.min(0, g.base + dx)));
  }

  function finish() {
    const g = gesture.current;
    gesture.current = null;
    if (g?.mode === 'drag') {
      const finalOffset = offset ?? g.base;
      justDragged.current = true;
      // The click that follows a drag must not open the song.
      setTimeout(() => (justDragged.current = false), 0);
      onOpenChange(finalOffset < -reveal / 2);
    }
    setOffset(null);
  }

  // A drag's trailing click is swallowed; a plain tap on an open row only
  // closes it rather than opening the song underneath.
  function handleClickCapture(e: React.MouseEvent) {
    if (justDragged.current) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if (open) {
      e.preventDefault();
      e.stopPropagation();
      onOpenChange(false);
    }
  }

  if (!enabled) return <li className={`song-row ${className}`}>{children}</li>;

  return (
    <li className="song-row song-row-swipe">
      <div className="swipe-rate-actions" style={{ width: reveal, visibility: x < 0 ? 'visible' : 'hidden' }}>
        {ratingScale.map((r, i) => (
          <button
            key={r.label}
            type="button"
            className="swipe-rate-btn"
            style={{ background: ratingColor(i, ratingScale.length) }}
            tabIndex={open ? 0 : -1}
            onClick={() => {
              onOpenChange(false);
              onRate(r.label);
            }}
          >
            {r.label}
          </button>
        ))}
      </div>
      <div
        className={`song-row-slide ${className}`}
        style={{ transform: `translateX(${x}px)`, transition: offset === null ? 'transform 0.18s ease' : 'none' }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finish}
        onPointerCancel={finish}
        onClickCapture={handleClickCapture}
      >
        {children}
      </div>
    </li>
  );
}
