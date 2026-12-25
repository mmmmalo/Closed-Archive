import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Copy, FolderOpen, Minus, Monitor, Square } from 'lucide-react';
import { Button } from '@client/src/components/ui/button';
import type { GameEndingChoice } from '@shared/api.interface';
import { getGameErrorMessage } from '@client/src/lib/game-error';
import AchievementsPanel from '../AchievementsPanel';
import CaseWorkspace from '../CaseWorkspace';
import DossierArchive from '../DossierArchive';
import FinalEndingDialog from '../FinalEndingDialog';
import LandingView from '../LandingView';
import MessagesPanel from '../MessagesPanel';
import RetrievalPanel from '../RetrievalPanel';
import CallOverlay from '../CallOverlay';
import SurveillancePanel from '../SurveillancePanel';
import { useIncomingCalls } from '../useIncomingCalls';
import { useAchievements, useEndingChoice, useGameCases, useGameThread } from '../hooks';
import { useGameAudio } from '../useGameAudio';
import OsDesktop from './OsDesktop';
import type { OsLauncherId } from './OsDesktop';
import EntrySplash from './EntrySplash';
import OrientationManual from './OrientationManual';
import OsWindow from './OsWindow';
import type { OsRect } from './os-types';
import { isArchiveOpenPersisted, useWindowManager } from './useWindowManager';
import type { OsWindowId } from './useWindowManager';
import './os.css';

const COMPUTER_MIN_W = 720;
const COMPUTER_MIN_H = 480;
const ONBOARD_STORAGE_KEY = 'sealed_onboarded';

type IntroPhase = 'entry' | 'done';

function readIntroPhase(hasCase: boolean): IntroPhase {
  if (hasCase) return 'done';
  try {
    return window.sessionStorage.getItem(ONBOARD_STORAGE_KEY) === '1'
      ? 'done'
      : 'entry';
  } catch {
    return 'entry';
  }
}

function persistOnboarded(): void {
  try {
    window.sessionStorage.setItem(ONBOARD_STORAGE_KEY, '1');
  } catch {
    // 存储不可用时仅本次内存态生效
  }
}

interface ViewportSize {
  w: number;
  h: number;
}

interface ComputerDragState {
  mode: 'move' | 'resize';
  pointerId: number;
  startX: number;
  startY: number;
  rect: OsRect;
  viewportW: number;
  viewportH: number;
}

const clamp = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), max);

function readViewport(): ViewportSize {
  if (typeof window === 'undefined') return { w: 1440, h: 900 };
  return { w: window.innerWidth, h: window.innerHeight };
}

function defaultComputerRect(viewport: ViewportSize): OsRect {
  const minW = Math.min(COMPUTER_MIN_W, viewport.w);
  const minH = Math.min(COMPUTER_MIN_H, viewport.h);
  const w = clamp(Math.round(viewport.w * 0.94), minW, viewport.w);
  const h = clamp(Math.round(viewport.h * 0.94), minH, viewport.h);
  const x = clamp(
    Math.round((viewport.w - w) / 2),
    0,
    Math.max(0, viewport.w - w),
  );
  const y = clamp(
    Math.round((viewport.h - h) / 2),
    0,
    Math.max(0, viewport.h - h),
  );
  return { x, y, w, h };
}

function clampComputerRect(rect: OsRect, viewport: ViewportSize): OsRect {
  const minW = Math.min(COMPUTER_MIN_W, viewport.w);
  const minH = Math.min(COMPUTER_MIN_H, viewport.h);
  const w = clamp(rect.w, minW, viewport.w);
  const h = clamp(rect.h, minH, viewport.h);
  const x = clamp(rect.x, 0, Math.max(0, viewport.w - w));
  const y = clamp(rect.y, 0, Math.max(0, viewport.h - h));
  if (w === rect.w && h === rect.h && x === rect.x && y === rect.y) return rect;
  return { x, y, w, h };
}

const OsShell: React.FC = () => {
  const { caseId } = useParams<{ caseId: string }>();
  const navigate = useNavigate();
  const casesQuery = useGameCases();
  const threadQuery = useGameThread();
  const achievementsQuery = useAchievements();
  const endingChoiceMutation = useEndingChoice();
  const { muted, toggleMuted } = useGameAudio();

  const desktopRef = useRef<HTMLDivElement | null>(null);
  const {
    windows,
    focusedId,
    openWindow,
    closeWindow,
    focusWindow,
    minimizeWindow,
    toggleMaximize,
    setWindowRect,
  } = useWindowManager(desktopRef);

  const [endingOpen, setEndingOpen] = useState<boolean>(false);
  const [sixthEndingOpen, setSixthEndingOpen] = useState<boolean>(false);
  const [achievementsOpen, setAchievementsOpen] = useState<boolean>(false);
  const [dossierOpen, setDossierOpen] = useState<boolean>(false);
  const [retrievalOpen, setRetrievalOpen] = useState<boolean>(false);
  const [messagesOpen, setMessagesOpen] = useState<boolean>(false);
  const [surveillanceOpen, setSurveillanceOpen] = useState<boolean>(false);
  const [orientationOpen, setOrientationOpen] = useState<boolean>(false);
  const [glitch, setGlitch] = useState<boolean>(false);
  const glitchTimerRef = useRef<number | null>(null);

  const [introPhase, setIntroPhase] = useState<IntroPhase>(() =>
    readIntroPhase(Boolean(caseId)),
  );
  const [computerRect, setComputerRect] = useState<OsRect>(() =>
    defaultComputerRect(readViewport()),
  );
  const [computerMinimized, setComputerMinimized] = useState<boolean>(false);
  const [computerMaximized, setComputerMaximized] = useState<boolean>(false);

  const computerDragRef = useRef<ComputerDragState | null>(null);
  const computerCaptureRef = useRef<{
    element: Element;
    pointerId: number;
  } | null>(null);

  useEffect(() => {
    if (caseId) {
      openWindow('workspace');
      minimizeWindow('archive');
      return;
    }
    closeWindow('workspace');
    if (isArchiveOpenPersisted()) openWindow('archive');
  }, [caseId, openWindow, minimizeWindow, closeWindow]);

  useEffect(() => {
    const handleResize = (): void => {
      setComputerRect((prev) => clampComputerRect(prev, readViewport()));
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleComputerMove = useCallback((event: PointerEvent): void => {
    const drag = computerDragRef.current;
    if (!drag || event.pointerId !== drag.pointerId) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (drag.mode === 'move') {
      setComputerRect({
        x: clamp(
          drag.rect.x + dx,
          0,
          Math.max(0, drag.viewportW - drag.rect.w),
        ),
        y: clamp(
          drag.rect.y + dy,
          0,
          Math.max(0, drag.viewportH - drag.rect.h),
        ),
        w: drag.rect.w,
        h: drag.rect.h,
      });
      return;
    }
    const minW = Math.min(COMPUTER_MIN_W, drag.viewportW);
    const minH = Math.min(COMPUTER_MIN_H, drag.viewportH);
    const maxW = Math.max(minW, drag.viewportW - drag.rect.x);
    const w = clamp(drag.rect.w + dx, minW, maxW);
    const bottom = drag.rect.y + drag.rect.h;
    const maxH = Math.max(minH, bottom);
    const h = clamp(drag.rect.h - dy, minH, maxH);
    setComputerRect({ x: drag.rect.x, y: bottom - h, w, h });
  }, []);

  const handleComputerEnd = useCallback(
    (event: PointerEvent): void => {
      const drag = computerDragRef.current;
      if (!drag || event.pointerId !== drag.pointerId) return;
      computerDragRef.current = null;
      const capture = computerCaptureRef.current;
      if (capture && capture.element.hasPointerCapture(capture.pointerId)) {
        capture.element.releasePointerCapture(capture.pointerId);
      }
      computerCaptureRef.current = null;
      window.removeEventListener('pointermove', handleComputerMove);
      window.removeEventListener('pointerup', handleComputerEnd);
      window.removeEventListener('pointercancel', handleComputerEnd);
    },
    [handleComputerMove],
  );

  useEffect(() => {
    return () => {
      window.removeEventListener('pointermove', handleComputerMove);
      window.removeEventListener('pointerup', handleComputerEnd);
      window.removeEventListener('pointercancel', handleComputerEnd);
    };
  }, [handleComputerMove, handleComputerEnd]);

  const startComputerDrag = (
    event: React.PointerEvent<HTMLElement>,
    mode: ComputerDragState['mode'],
  ): void => {
    if (event.button !== 0) return;
    if (mode === 'move' && computerMaximized) return;
    event.preventDefault();
    const viewport = readViewport();
    computerDragRef.current = {
      mode,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      rect: computerRect,
      viewportW: viewport.w,
      viewportH: viewport.h,
    };
    const element = event.currentTarget;
    element.setPointerCapture(event.pointerId);
    computerCaptureRef.current = { element, pointerId: event.pointerId };
    window.addEventListener('pointermove', handleComputerMove);
    window.addEventListener('pointerup', handleComputerEnd);
    window.addEventListener('pointercancel', handleComputerEnd);
  };

  const handleChromePointerDown = (
    event: React.PointerEvent<HTMLDivElement>,
  ): void => {
    const target = event.target;
    if (target instanceof Element && target.closest('button')) return;
    startComputerDrag(event, 'move');
  };

  const handleChromeResizePointerDown = (
    event: React.PointerEvent<HTMLButtonElement>,
  ): void => {
    event.stopPropagation();
    startComputerDrag(event, 'resize');
  };

  const caseList = casesQuery.data ?? [];
  const activeCase = caseList.find((item) => item.id === caseId) ?? null;
  const workspaceTitle = activeCase ? `现场 · ${activeCase.title}` : '案件现场';
  const solvedCaseIds = caseList
    .filter((item) => item.solved)
    .map((item) => item.id);

  const handleLaunch = useCallback(
    (launcher: OsLauncherId): void => {
      if (launcher === 'archive') {
        openWindow('archive');
        return;
      }
      if (launcher === 'orientation') {
        setOrientationOpen(true);
        return;
      }
      if (launcher === 'retrieval') {
        setRetrievalOpen(true);
        return;
      }
      if (launcher === 'achievements') {
        setAchievementsOpen(true);
        return;
      }
      if (launcher === 'messages') {
        setMessagesOpen(true);
        return;
      }
      if (launcher === 'surveillance') {
        setSurveillanceOpen(true);
        return;
      }
      setDossierOpen(true);
    },
    [openWindow],
  );

  const handleWindowSelect = useCallback(
    (id: OsWindowId): void => {
      const entry = windows[id];
      if (!entry) return;
      if (entry.minimized || focusedId !== id) {
        focusWindow(id);
        return;
      }
      minimizeWindow(id);
    },
    [windows, focusedId, focusWindow, minimizeWindow],
  );

  const handleEnterCase = useCallback(
    (id: string): void => {
      navigate(`/case/${id}`);
    },
    [navigate],
  );

  const handleWorkspaceBack = useCallback((): void => {
    navigate('/');
  }, [navigate]);

  const handleEntryDone = useCallback((): void => {
    persistOnboarded();
    setIntroPhase('done');
  }, []);

  const handleEndingChoice = useCallback(
    (choice: GameEndingChoice): void => {
      endingChoiceMutation.mutate(choice, {
        onError: (error) => {
          toast.error(getGameErrorMessage(error, '抉择失败，请稍后重试。'));
        },
      });
    },
    [endingChoiceMutation],
  );

  const triggerGlitch = useCallback((): void => {
    setGlitch(true);
    if (glitchTimerRef.current !== null) window.clearTimeout(glitchTimerRef.current);
    glitchTimerRef.current = window.setTimeout(() => setGlitch(false), 900);
  }, []);

  useEffect(() => {
    return () => {
      if (glitchTimerRef.current !== null) window.clearTimeout(glitchTimerRef.current);
    };
  }, []);

  const calls = useIncomingCalls(
    {
      solvedCount: solvedCaseIds.length,
      traceCount: threadQuery.data?.traceCount ?? 0,
      finalUnlocked: threadQuery.data?.finalUnlocked ?? false,
      sixthSolved: threadQuery.data?.sixthSolved ?? false,
    },
    introPhase === 'done',
  );

  const archiveEntry = windows.archive;
  const workspaceEntry = windows.workspace;
  const computerStyle: React.CSSProperties | undefined = computerMaximized
    ? undefined
    : {
        left: `${computerRect.x}px`,
        top: `${computerRect.y}px`,
        width: `${computerRect.w}px`,
        height: `${computerRect.h}px`,
      };

  return (
    <div className="sealed-app os-shell">
      <div className="os-backdrop" aria-hidden="true" />
      <div
        className={`os-computer${
          computerMaximized ? ' is-maximized' : ''
        }${computerMinimized ? ' is-minimized' : ''}`}
        style={computerStyle}
        role="region"
        aria-label="FEI-OS 密封层档案终端"
        aria-hidden={computerMinimized ? true : undefined}
      >
        <header className="os-chrome" onPointerDown={handleChromePointerDown}>
          <span className="os-chrome-brand">
            <Monitor aria-hidden="true" />
            <span>FEI-OS // 密封层档案终端</span>
          </span>
          <div className="os-chrome-actions">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="os-chrome-btn"
              aria-label="最小化电脑窗口"
              onClick={() => setComputerMinimized(true)}
            >
              <Minus aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="os-chrome-btn"
              aria-label={computerMaximized ? '还原电脑窗口' : '最大化电脑窗口'}
              onClick={() => setComputerMaximized((value) => !value)}
            >
              {computerMaximized ? (
                <Copy aria-hidden="true" />
              ) : (
                <Square aria-hidden="true" />
              )}
            </Button>
          </div>
          {computerMaximized ? null : (
            <button
              type="button"
              className="os-chrome-resize"
              aria-label="调整电脑窗口大小"
              onPointerDown={handleChromeResizePointerDown}
            />
          )}
        </header>
        <div className="os-computer-body">
          <OsDesktop
            desktopRef={desktopRef}
            windows={windows}
            focusedId={focusedId}
            workspaceTitle={workspaceTitle}
            muted={muted}
            onToggleMuted={toggleMuted}
            onLaunch={handleLaunch}
            onWindowSelect={handleWindowSelect}
          >
            {archiveEntry ? (
              <OsWindow
                title="案卷档案"
                icon={<FolderOpen aria-hidden="true" />}
                rect={archiveEntry.rect}
                zIndex={archiveEntry.zIndex}
                focused={focusedId === 'archive'}
                minimized={archiveEntry.minimized}
                maximized={archiveEntry.maximized}
                onFocus={() => focusWindow('archive')}
                onClose={() => closeWindow('archive')}
                onMinimize={() => minimizeWindow('archive')}
                onMaximize={() => toggleMaximize('archive')}
                onRectChange={(rect) => setWindowRect('archive', rect)}
              >
                <LandingView
                  onEnter={handleEnterCase}
                  onOpenEnding={() => setEndingOpen(true)}
                  onOpenSixthEnding={() => setSixthEndingOpen(true)}
                />
              </OsWindow>
            ) : null}
            {caseId && workspaceEntry ? (
              <OsWindow
                title={workspaceTitle}
                icon={<Monitor aria-hidden="true" />}
                rect={workspaceEntry.rect}
                zIndex={workspaceEntry.zIndex}
                focused={focusedId === 'workspace'}
                minimized={workspaceEntry.minimized}
                maximized={workspaceEntry.maximized}
                onFocus={() => focusWindow('workspace')}
                onClose={handleWorkspaceBack}
                onMinimize={() => minimizeWindow('workspace')}
                onMaximize={() => toggleMaximize('workspace')}
                onRectChange={(rect) => setWindowRect('workspace', rect)}
              >
                <CaseWorkspace
                  key={caseId}
                  caseId={caseId}
                  onBack={handleWorkspaceBack}
                />
              </OsWindow>
            ) : null}
          </OsDesktop>
        </div>
      </div>

      {computerMinimized ? (
        <button
          type="button"
          className="os-computer-min"
          aria-label="还原电脑窗口"
          onClick={() => setComputerMinimized(false)}
        >
          <Monitor aria-hidden="true" />
          <span>FEI-OS // 密封层档案终端</span>
        </button>
      ) : null}

      {introPhase === 'entry' ? <EntrySplash onDone={handleEntryDone} /> : null}

      <OrientationManual
        open={orientationOpen}
        onOpenChange={setOrientationOpen}
      />

      <FinalEndingDialog
        open={endingOpen}
        onOpenChange={setEndingOpen}
        ending={threadQuery.data?.ending ?? null}
        onBack={() => setEndingOpen(false)}
      />

      <FinalEndingDialog
        open={sixthEndingOpen}
        onOpenChange={setSixthEndingOpen}
        ending={threadQuery.data?.sixthEnding ?? null}
        choiceRequired={
          (threadQuery.data?.sixthSolved ?? false) &&
          !threadQuery.data?.endingChoice
        }
        onChoose={handleEndingChoice}
        onBack={() => setSixthEndingOpen(false)}
      />

      <RetrievalPanel
        open={retrievalOpen}
        onOpenChange={setRetrievalOpen}
        onForbidden={triggerGlitch}
      />

      <SurveillancePanel
        open={surveillanceOpen}
        onOpenChange={setSurveillanceOpen}
        caseTitle={activeCase ? activeCase.title : '档案室'}
      />

      <CallOverlay
        script={calls.script}
        phase={calls.phase}
        lineIdx={calls.lineIdx}
        responseLines={calls.responseLines}
        onAnswer={calls.answer}
        onDecline={calls.decline}
        onNext={calls.next}
        onChoose={calls.choose}
        onHangup={calls.hangup}
      />

      {glitch ? <div className="sc-glitch" aria-hidden="true" /> : null}

      <AchievementsPanel
        open={achievementsOpen}
        onOpenChange={setAchievementsOpen}
        overview={achievementsQuery.data ?? null}
        loading={achievementsQuery.isLoading}
      />

      <DossierArchive
        open={dossierOpen}
        onOpenChange={setDossierOpen}
        solvedCaseIds={solvedCaseIds}
        sixthSolved={threadQuery.data?.sixthSolved ?? false}
      />

      <MessagesPanel
        open={messagesOpen}
        onOpenChange={setMessagesOpen}
        solvedCaseIds={solvedCaseIds}
        traceCount={threadQuery.data?.traceCount ?? 0}
        memoryCount={threadQuery.data?.memoryCount ?? 0}
        finalUnlocked={threadQuery.data?.finalUnlocked ?? false}
        sixthSolved={threadQuery.data?.sixthSolved ?? false}
        extra={calls.extraMessages}
      />
    </div>
  );
};

export default OsShell;
