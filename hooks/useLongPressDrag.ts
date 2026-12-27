import React, { useCallback, useEffect, useRef, useState } from 'react';

export interface ActiveDragState {
  scope: string;
  fromIndex: number;
  overIndex: number;
  pointerX: number;
  pointerY: number;
  label: string;
}

export function reorderList<T>(list: T[], fromIndex: number, toIndex: number): T[] {
  if (
    fromIndex === toIndex ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= list.length ||
    toIndex >= list.length
  ) {
    return list;
  }
  const next = [...list];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

interface UseLongPressDragOptions {
  holdDelayMs?: number;
  moveCancelThresholdPx?: number;
  onReorder: (scope: string, fromIndex: number, toIndex: number) => void;
}

interface PendingPress {
  scope: string;
  fromIndex: number;
  label: string;
  startX: number;
  startY: number;
  pointerId: number;
  timerId: number;
}

export function useLongPressDrag({
  holdDelayMs = 200,
  moveCancelThresholdPx = 8,
  onReorder,
}: UseLongPressDragOptions) {
  const [dragState, setDragState] = useState<ActiveDragState | null>(null);
  const dragStateRef = useRef<ActiveDragState | null>(null);
  const pendingRef = useRef<PendingPress | null>(null);
  const suppressClickRef = useRef(false);
  const onReorderRef = useRef(onReorder);
  onReorderRef.current = onReorder;

  const clearPending = useCallback(() => {
    if (pendingRef.current) {
      window.clearTimeout(pendingRef.current.timerId);
      pendingRef.current = null;
    }
  }, []);

  const findHoveredIndex = useCallback((scope: string, clientX: number, clientY: number): number | null => {
    const elements = document.elementsFromPoint(clientX, clientY);
    for (const el of elements) {
      const target = (el as HTMLElement).closest?.('[data-drag-scope]') as HTMLElement | null;
      if (!target) continue;
      if (target.dataset.dragScope === scope) {
        const idx = Number(target.dataset.dragIndex);
        if (Number.isInteger(idx) && idx >= 0) {
          return idx;
        }
      }
    }
    return null;
  }, []);

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      const pending = pendingRef.current;
      if (pending && e.pointerId === pending.pointerId) {
        const dx = e.clientX - pending.startX;
        const dy = e.clientY - pending.startY;
        if (Math.hypot(dx, dy) > moveCancelThresholdPx) {
          clearPending();
        }
        return;
      }

      const active = dragStateRef.current;
      if (!active) return;

      const hovered = findHoveredIndex(active.scope, e.clientX, e.clientY);
      const next: ActiveDragState = {
        ...active,
        pointerX: e.clientX,
        pointerY: e.clientY,
        overIndex: hovered !== null ? hovered : active.overIndex,
      };
      dragStateRef.current = next;
      setDragState(next);
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (dragStateRef.current) {
        e.preventDefault();
      }
    };

    const finishDrag = () => {
      clearPending();
      const active = dragStateRef.current;
      if (!active) return;

      dragStateRef.current = null;
      setDragState(null);

      if (active.fromIndex !== active.overIndex) {
        onReorderRef.current(active.scope, active.fromIndex, active.overIndex);
      }

      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 100);
    };

    const cancelDrag = () => {
      clearPending();
      if (!dragStateRef.current) return;
      dragStateRef.current = null;
      setDragState(null);
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 100);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && dragStateRef.current) {
        e.stopPropagation();
        cancelDrag();
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('touchmove', handleTouchMove, { passive: false });
    window.addEventListener('pointerup', finishDrag);
    window.addEventListener('pointercancel', cancelDrag);
    window.addEventListener('keydown', handleKeyDown, true);

    return () => {
      clearPending();
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('pointerup', finishDrag);
      window.removeEventListener('pointercancel', cancelDrag);
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [clearPending, findHoveredIndex, moveCancelThresholdPx]);

  const startLongPress = useCallback(
    (scope: string, index: number, label: string, e: React.PointerEvent<HTMLElement>) => {
      if (e.button !== 0) return;
      const targetEl = e.target as HTMLElement | null;
      if (targetEl?.closest('[data-no-drag="true"]')) return;

      clearPending();
      const startX = e.clientX;
      const startY = e.clientY;
      const pointerId = e.pointerId;

      const timerId = window.setTimeout(() => {
        pendingRef.current = null;
        suppressClickRef.current = true;
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          try {
            navigator.vibrate(18);
          } catch {
            // Ignore vibration permission errors
          }
        }
        const active: ActiveDragState = {
          scope,
          fromIndex: index,
          overIndex: index,
          pointerX: startX,
          pointerY: startY,
          label,
        };
        dragStateRef.current = active;
        setDragState(active);
      }, holdDelayMs);

      pendingRef.current = {
        scope,
        fromIndex: index,
        label,
        startX,
        startY,
        pointerId,
        timerId,
      };
    },
    [clearPending, holdDelayMs]
  );

  const shouldSuppressClick = useCallback(() => suppressClickRef.current, []);

  return {
    dragState,
    startLongPress,
    shouldSuppressClick,
  };
}
