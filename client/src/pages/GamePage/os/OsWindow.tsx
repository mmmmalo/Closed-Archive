import React, { useCallback, useEffect, useRef } from 'react';
import { Copy, Minus, Square, X } from 'lucide-react';
import { Button } from '@client/src/components/ui/button';
import { OS_WINDOW_MIN_H, OS_WINDOW_MIN_W } from './os-types';
import type { OsRect } from './os-types';

export interface OsWindowProps {
  title: string;
  icon?: React.ReactNode;
  rect: OsRect;
  zIndex: number;
  focused: boolean;
  minimized: boolean;
  onFocus: () => void;
  onClose: () => void;
  onMinimize: () => void;
  onMaximize: () => void;
  maximized: boolean;
  onRectChange: (rect: OsRect) => void;
  children: React.ReactNode;
}

interface WindowDragState {
  mode: 'move' | 'resize';
  pointerId: number;
  startX: number;
  startY: number;
  rect: OsRect;
  boundsW: number;
  boundsH: number;
}

const clamp = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), max);

const OsWindow: React.FC<OsWindowProps> = ({
  title,
  icon,
  rect,
  zIndex,
  focused,
  minimized,
  onFocus,
  onClose,
  onMinimize,
  onMaximize,
  maximized,
  onRectChange,
  children,
}) => {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<WindowDragState | null>(null);
  const captureRef = useRef<{ element: Element; pointerId: number } | null>(null);
  const rectChangeRef = useRef(onRectChange);

  useEffect(() => {
    rectChangeRef.current = onRectChange;
  }, [onRectChange]);

  const handleMove = useCallback((event: PointerEvent): void => {
    const drag = dragRef.current;
    if (!drag || event.pointerId !== drag.pointerId) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (drag.mode === 'move') {
      const maxX = Math.max(0, drag.boundsW - drag.rect.w);
      const maxY = Math.max(0, drag.boundsH - drag.rect.h);
      rectChangeRef.current({
        x: clamp(drag.rect.x + dx, 0, maxX),
        y: clamp(drag.rect.y + dy, 0, maxY),
        w: drag.rect.w,
        h: drag.rect.h,
      });
      return;
    }
    const maxW = Math.max(0, drag.boundsW - drag.rect.x);
    const maxH = Math.max(0, drag.boundsH - drag.rect.y);
    const minW = Math.min(OS_WINDOW_MIN_W, maxW);
    const minH = Math.min(OS_WINDOW_MIN_H, maxH);
    rectChangeRef.current({
      x: drag.rect.x,
      y: drag.rect.y,
      w: clamp(drag.rect.w + dx, minW, maxW),
      h: clamp(drag.rect.h + dy, minH, maxH),
    });
  }, []);

  const handleEnd = useCallback((event: PointerEvent): void => {
    const drag = dragRef.current;
    if (!drag || event.pointerId !== drag.pointerId) return;
    dragRef.current = null;
    const capture = captureRef.current;
    if (capture && capture.element.hasPointerCapture(capture.pointerId)) {
      capture.element.releasePointerCapture(capture.pointerId);
    }
    captureRef.current = null;
    window.removeEventListener('pointermove', handleMove);
    window.removeEventListener('pointerup', handleEnd);
    window.removeEventListener('pointercancel', handleEnd);
  }, [handleMove]);

  useEffect(() => {
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleEnd);
      window.removeEventListener('pointercancel', handleEnd);
    };
  }, [handleMove, handleEnd]);

  const startDrag = (
    event: React.PointerEvent<HTMLElement>,
    mode: WindowDragState['mode'],
  ): void => {
    if (event.button !== 0) return;
    if (mode === 'move' && maximized) return;
    const parent = rootRef.current?.parentElement;
    if (!parent) return;
    event.preventDefault();
    const taskbar = parent.querySelector('.os-taskbar');
    const taskbarH =
      taskbar instanceof HTMLElement ? taskbar.offsetHeight : 0;
    dragRef.current = {
      mode,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      rect,
      boundsW: parent.clientWidth,
      boundsH: Math.max(0, parent.clientHeight - taskbarH),
    };
    const element = event.currentTarget;
    element.setPointerCapture(event.pointerId);
    captureRef.current = { element, pointerId: event.pointerId };
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleEnd);
    window.addEventListener('pointercancel', handleEnd);
    onFocus();
  };

  const handleBarPointerDown = (
    event: React.PointerEvent<HTMLDivElement>,
  ): void => {
    const target = event.target;
    if (target instanceof Element && target.closest('button')) return;
    startDrag(event, 'move');
  };

  const handleResizePointerDown = (
    event: React.PointerEvent<HTMLButtonElement>,
  ): void => {
    event.stopPropagation();
    startDrag(event, 'resize');
  };

  const windowStyle: React.CSSProperties = maximized
    ? { zIndex }
    : {
        left: `${rect.x}px`,
        top: `${rect.y}px`,
        width: `${rect.w}px`,
        height: `${rect.h}px`,
        zIndex,
      };

  const className = [
    'os-window',
    focused ? 'is-focused' : '',
    maximized ? 'is-maximized' : '',
    minimized ? 'is-minimized' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      ref={rootRef}
      className={className}
      style={windowStyle}
      role="dialog"
      aria-label={title}
      aria-hidden={minimized ? true : undefined}
      onPointerDown={onFocus}
    >
      <div
        className="os-window-bar"
        onPointerDown={handleBarPointerDown}
      >
        {icon ? (
          <span className="os-window-icon" aria-hidden="true">
            {icon}
          </span>
        ) : null}
        <span className="os-window-title">{title}</span>
        <div className="os-window-actions">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="os-win-btn"
            aria-label={`最小化 ${title}`}
            onClick={onMinimize}
          >
            <Minus aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="os-win-btn"
            aria-label={maximized ? `还原 ${title}` : `最大化 ${title}`}
            onClick={onMaximize}
          >
            {maximized ? (
              <Copy aria-hidden="true" />
            ) : (
              <Square aria-hidden="true" />
            )}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="os-win-btn is-close"
            aria-label={`关闭 ${title}`}
            onClick={onClose}
          >
            <X aria-hidden="true" />
          </Button>
        </div>
      </div>
      <div className="os-window-body">{children}</div>
      {maximized ? null : (
        <button
          type="button"
          className="os-window-resize"
          aria-label={`调整 ${title} 窗口大小`}
          onPointerDown={handleResizePointerDown}
        />
      )}
    </div>
  );
};

export default OsWindow;
