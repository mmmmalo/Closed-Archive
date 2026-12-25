import React, { useEffect, useState } from 'react';
import type { RefObject } from 'react';
import {
  Award,
  BookOpen,
  Cctv,
  FileText,
  FolderOpen,
  Inbox,
  Monitor,
  Search,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Button } from '@client/src/components/ui/button';
import { OS_WINDOW_IDS } from './useWindowManager';
import type { OsWindowId, OsWindowMap } from './useWindowManager';

export type OsLauncherId =
  | 'archive'
  | 'orientation'
  | 'retrieval'
  | 'achievements'
  | 'dossier'
  | 'messages'
  | 'surveillance';

interface OsLauncher {
  id: OsLauncherId;
  label: string;
  icon: React.ReactNode;
}

const LAUNCHERS: OsLauncher[] = [
  { id: 'archive', label: '案卷档案', icon: <FolderOpen aria-hidden="true" /> },
  { id: 'orientation', label: '新人指引', icon: <BookOpen aria-hidden="true" /> },
  { id: 'retrieval', label: '内部检索', icon: <Search aria-hidden="true" /> },
  { id: 'achievements', label: '成就档案', icon: <Award aria-hidden="true" /> },
  { id: 'dossier', label: '人物卷宗', icon: <FileText aria-hidden="true" /> },
  { id: 'messages', label: '上级通讯', icon: <Inbox aria-hidden="true" /> },
  { id: 'surveillance', label: '监控墙', icon: <Cctv aria-hidden="true" /> },
];

interface OsDesktopProps {
  desktopRef: RefObject<HTMLDivElement | null>;
  windows: OsWindowMap;
  focusedId: OsWindowId | null;
  workspaceTitle: string;
  muted: boolean;
  onToggleMuted: () => void;
  onLaunch: (launcher: OsLauncherId) => void;
  onWindowSelect: (id: OsWindowId) => void;
  children: React.ReactNode;
}

const pad2 = (value: number): string => String(value).padStart(2, '0');

const formatClock = (date: Date): string =>
  `${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`;

const OsDesktop: React.FC<OsDesktopProps> = ({
  desktopRef,
  windows,
  focusedId,
  workspaceTitle,
  muted,
  onToggleMuted,
  onLaunch,
  onWindowSelect,
  children,
}) => {
  const [now, setNow] = useState<Date>(() => new Date());
  const [shiftLeft, setShiftLeft] = useState<number>(600);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
      setShiftLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div ref={desktopRef} className="os-desktop">
      <div className="os-wallpaper" aria-hidden="true" />
      <div className="os-icons" role="group" aria-label="桌面图标">
        {LAUNCHERS.map((launcher) => (
          <button
            key={launcher.id}
            type="button"
            className="os-icon-btn"
            aria-label={launcher.label}
            onClick={() => onLaunch(launcher.id)}
          >
            {launcher.icon}
            <span className="os-icon-label">{launcher.label}</span>
          </button>
        ))}
      </div>
      <div className="os-window-layer">{children}</div>
      <footer className="os-taskbar">
        <div className="os-taskbar-brand">
          <span className="os-brand-dot" aria-hidden="true" />
          <span className="os-brand-text">FEI-OS</span>
        </div>
        <div className="os-taskbar-windows" role="group" aria-label="已开窗口">
          {OS_WINDOW_IDS.map((id) => {
            const entry = windows[id];
            if (!entry) return null;
            const label = id === 'archive' ? '案卷档案' : workspaceTitle;
            const active = focusedId === id && !entry.minimized;
            return (
              <button
                key={id}
                type="button"
                className={`os-task-btn${active ? ' is-active' : ''}${
                  entry.minimized ? ' is-minimized' : ''
                }`}
                aria-pressed={active}
                onClick={() => onWindowSelect(id)}
              >
                {id === 'archive' ? (
                  <FolderOpen aria-hidden="true" />
                ) : (
                  <Monitor aria-hidden="true" />
                )}
                <span>{label}</span>
              </button>
            );
          })}
        </div>
        <div className="os-taskbar-right">
          <span
            className={`os-shift${shiftLeft <= 60 ? ' is-low' : ''}`}
            aria-label="班次剩余时间"
          >
            SHIFT T-{pad2(Math.floor(shiftLeft / 60))}:{pad2(shiftLeft % 60)}
          </span>
          <span className="os-clock" aria-label="系统时间">
            {formatClock(now)}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="sc-audio-btn os-audio-btn"
            aria-label={muted ? '开启音效' : '关闭音效'}
            aria-pressed={!muted}
            onClick={onToggleMuted}
          >
            {muted ? (
              <VolumeX aria-hidden="true" />
            ) : (
              <Volume2 aria-hidden="true" />
            )}
          </Button>
        </div>
      </footer>
    </div>
  );
};

export default OsDesktop;
