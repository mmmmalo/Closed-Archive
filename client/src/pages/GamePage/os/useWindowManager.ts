import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { RefObject } from 'react';
import { OS_WINDOW_MIN_H, OS_WINDOW_MIN_W } from './os-types';
import type { OsRect } from './os-types';

export type OsWindowId = 'archive' | 'workspace';

export const OS_WINDOW_IDS: OsWindowId[] = ['archive', 'workspace'];

export interface OsSize {
  w: number;
  h: number;
}

export interface OsWindowEntry {
  rect: OsRect;
  zIndex: number;
  minimized: boolean;
  maximized: boolean;
}

export type OsWindowMap = Record<OsWindowId, OsWindowEntry | null>;

export interface WindowManager {
  windows: OsWindowMap;
  focusedId: OsWindowId | null;
  openWindow: (id: OsWindowId) => void;
  closeWindow: (id: OsWindowId) => void;
  focusWindow: (id: OsWindowId) => void;
  minimizeWindow: (id: OsWindowId) => void;
  toggleMaximize: (id: OsWindowId) => void;
  setWindowRect: (id: OsWindowId, rect: OsRect) => void;
}

const EMPTY_WINDOWS: OsWindowMap = { archive: null, workspace: null };
const ARCHIVE_OPEN_KEY = 'sealed_archive_open';

export function isArchiveOpenPersisted(): boolean {
  try {
    return window.sessionStorage.getItem(ARCHIVE_OPEN_KEY) === '1';
  } catch {
    return false;
  }
}

function persistArchiveOpen(open: boolean): void {
  try {
    if (open) window.sessionStorage.setItem(ARCHIVE_OPEN_KEY, '1');
    else window.sessionStorage.removeItem(ARCHIVE_OPEN_KEY);
  } catch {
    // 存储不可用时仅本次内存态生效
  }
}

const DEFAULT_RATIOS: Record<
  OsWindowId,
  { x: number; y: number; w: number; h: number }
> = {
  archive: { x: 0.12, y: 0.07, w: 0.7, h: 0.84 },
  workspace: { x: 0.1, y: 0.06, w: 0.84, h: 0.86 },
};

const NARROW_BREAKPOINT = 720;
const NARROW_TOP = 76;

const clamp = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), max);

function fallbackBounds(): OsSize {
  if (typeof window === 'undefined') return { w: 1280, h: 800 };
  return { w: window.innerWidth, h: window.innerHeight };
}

function defaultRect(id: OsWindowId, bounds: OsSize): OsRect {
  if (bounds.w < NARROW_BREAKPOINT) {
    const w = Math.max(240, bounds.w - 8);
    const h = Math.max(160, bounds.h - NARROW_TOP - 8);
    const x = Math.max(0, Math.round((bounds.w - w) / 2));
    const y = Math.min(NARROW_TOP, Math.max(0, bounds.h - h));
    return { x, y, w, h };
  }
  const ratio = DEFAULT_RATIOS[id];
  const maxW = Math.max(240, bounds.w - 16);
  const maxH = Math.max(160, bounds.h - 16);
  const w = clamp(
    Math.round(bounds.w * ratio.w),
    Math.min(OS_WINDOW_MIN_W, maxW),
    maxW,
  );
  const h = clamp(
    Math.round(bounds.h * ratio.h),
    Math.min(OS_WINDOW_MIN_H, maxH),
    maxH,
  );
  const x = clamp(
    Math.round(bounds.w * ratio.x),
    0,
    Math.max(0, bounds.w - w),
  );
  const y = clamp(
    Math.round(bounds.h * ratio.y),
    0,
    Math.max(0, bounds.h - h),
  );
  return { x, y, w, h };
}

function pickTopWindow(
  windows: OsWindowMap,
  exclude: OsWindowId | null,
): OsWindowId | null {
  let topId: OsWindowId | null = null;
  let topZ = -1;
  for (const id of OS_WINDOW_IDS) {
    if (id === exclude) continue;
    const entry = windows[id];
    if (!entry || entry.minimized) continue;
    if (entry.zIndex > topZ) {
      topZ = entry.zIndex;
      topId = id;
    }
  }
  return topId;
}

export function useWindowManager(
  desktopRef: RefObject<HTMLDivElement | null>,
): WindowManager {
  const [windows, setWindows] = useState<OsWindowMap>(EMPTY_WINDOWS);
  const [focusedId, setFocusedId] = useState<OsWindowId | null>(null);
  const boundsRef = useRef<OsSize>({ w: 0, h: 0 });
  const windowsRef = useRef<OsWindowMap>(EMPTY_WINDOWS);
  const zRef = useRef<number>(10);

  useEffect(() => {
    windowsRef.current = windows;
  }, [windows]);

  const nextZ = useCallback((): number => {
    zRef.current += 1;
    return zRef.current;
  }, []);

  const syncBounds = useCallback((next: OsSize): void => {
    const prev = boundsRef.current;
    if (prev.w === next.w && prev.h === next.h) return;
    boundsRef.current = next;
    setWindows((current) => {
      let changed = false;
      const updated: OsWindowMap = { ...current };
      for (const id of OS_WINDOW_IDS) {
        const entry = current[id];
        if (!entry) continue;
        const maxW = Math.max(240, next.w - 16);
        const maxH = Math.max(160, next.h - 16);
        const w = clamp(entry.rect.w, Math.min(OS_WINDOW_MIN_W, maxW), maxW);
        const h = clamp(entry.rect.h, Math.min(OS_WINDOW_MIN_H, maxH), maxH);
        const x = clamp(entry.rect.x, 0, Math.max(0, next.w - w));
        const y = clamp(entry.rect.y, 0, Math.max(0, next.h - h));
        const moved =
          w !== entry.rect.w ||
          h !== entry.rect.h ||
          x !== entry.rect.x ||
          y !== entry.rect.y;
        if (moved) {
          changed = true;
          updated[id] = { ...entry, rect: { x, y, w, h } };
        }
      }
      return changed ? updated : current;
    });
  }, []);

  useEffect(() => {
    const node = desktopRef.current;
    if (!node) return undefined;
    const measure = (): void => {
      if (node.clientWidth === 0 || node.clientHeight === 0) return;
      const taskbar = node.querySelector('.os-taskbar');
      const taskbarH =
        taskbar instanceof HTMLElement ? taskbar.offsetHeight : 0;
      syncBounds({
        w: node.clientWidth,
        h: Math.max(0, node.clientHeight - taskbarH),
      });
    };
    measure();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [desktopRef, syncBounds]);

  const openWindow = useCallback(
    (id: OsWindowId): void => {
      const bounds =
        boundsRef.current.w > 0 && boundsRef.current.h > 0
          ? boundsRef.current
          : fallbackBounds();
      const z = nextZ();
      if (id === 'archive') persistArchiveOpen(true);
      setWindows((current) => {
        const entry = current[id];
        if (entry) {
          return {
            ...current,
            [id]: { ...entry, minimized: false, zIndex: z },
          };
        }
        return {
          ...current,
          [id]: {
            rect: defaultRect(id, bounds),
            zIndex: z,
            minimized: false,
            maximized: false,
          },
        };
      });
      setFocusedId(id);
    },
    [nextZ],
  );

  const closeWindow = useCallback((id: OsWindowId): void => {
    if (id === 'archive') persistArchiveOpen(false);
    setWindows((current) => (current[id] ? { ...current, [id]: null } : current));
    setFocusedId((focused) => {
      if (focused !== id) return focused;
      return pickTopWindow(windowsRef.current, id);
    });
  }, []);

  const focusWindow = useCallback(
    (id: OsWindowId): void => {
      const z = nextZ();
      setWindows((current) => {
        const entry = current[id];
        if (!entry) return current;
        return {
          ...current,
          [id]: { ...entry, minimized: false, zIndex: z },
        };
      });
      setFocusedId(id);
    },
    [nextZ],
  );

  const minimizeWindow = useCallback((id: OsWindowId): void => {
    setWindows((current) => {
      const entry = current[id];
      if (!entry) return current;
      return { ...current, [id]: { ...entry, minimized: true } };
    });
    setFocusedId((focused) => {
      if (focused !== id) return focused;
      return pickTopWindow(windowsRef.current, id);
    });
  }, []);

  const toggleMaximize = useCallback(
    (id: OsWindowId): void => {
      const z = nextZ();
      setWindows((current) => {
        const entry = current[id];
        if (!entry) return current;
        return {
          ...current,
          [id]: {
            ...entry,
            maximized: !entry.maximized,
            minimized: false,
            zIndex: z,
          },
        };
      });
      setFocusedId(id);
    },
    [nextZ],
  );

  const setWindowRect = useCallback(
    (id: OsWindowId, rect: OsRect): void => {
      setWindows((current) => {
        const entry = current[id];
        if (!entry) return current;
        return { ...current, [id]: { ...entry, rect } };
      });
    },
    [],
  );

  return useMemo<WindowManager>(
    () => ({
      windows,
      focusedId,
      openWindow,
      closeWindow,
      focusWindow,
      minimizeWindow,
      toggleMaximize,
      setWindowRect,
    }),
    [
      windows,
      focusedId,
      openWindow,
      closeWindow,
      focusWindow,
      minimizeWindow,
      toggleMaximize,
      setWindowRect,
    ],
  );
}
