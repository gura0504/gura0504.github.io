import type React from 'react';
import { useCallback, useRef, useState } from 'react';

export interface DragBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export interface UseDraggableOptions {
  initialX: number;
  initialY: number;
  /** Disable drag when viewport width is at or below this breakpoint (e.g., 640px mobile). */
  disableBelowWidth?: number;
  /** When true, X represents distance from the right edge (e.g., CSS `right: Xpx`). */
  invertX?: boolean;
  getBounds?: () => DragBounds;
}

export function useDraggable({
  initialX,
  initialY,
  disableBelowWidth = 640,
  invertX = false,
  getBounds,
}: UseDraggableOptions) {
  const [pos, setPos] = useState({ x: initialX, y: initialY });
  const dragRef = useRef<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const onPointerDown = useCallback(
    (e: React.PointerEvent) => {
      if (typeof window !== 'undefined' && window.innerWidth <= disableBelowWidth) return;
      if ((e.target as HTMLElement).closest('button, a, input')) return;
      dragRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        origX: pos.x,
        origY: pos.y,
      };
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    },
    [disableBelowWidth, pos.x, pos.y]
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!dragRef.current) return;
      const { startX, startY, origX, origY } = dragRef.current;
      const dx = invertX ? startX - e.clientX : e.clientX - startX;
      const dy = e.clientY - startY;
      const bounds = getBounds
        ? getBounds()
        : {
            minX: 12,
            maxX: Math.max(12, window.innerWidth - 340),
            minY: 64,
            maxY: Math.max(64, window.innerHeight - 220),
          };

      setPos({
        x: Math.max(bounds.minX, Math.min(bounds.maxX, origX + dx)),
        y: Math.max(bounds.minY, Math.min(bounds.maxY, origY + dy)),
      });
    },
    [getBounds, invertX]
  );

  const onPointerUp = useCallback(() => {
    dragRef.current = null;
  }, []);

  return {
    pos,
    setPos,
    dragHandlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel: onPointerUp,
    },
  };
}
