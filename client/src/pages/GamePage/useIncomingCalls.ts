import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { buildIncomingCalls, type CallChoice, type CallMilestone, type CallScript } from './calls-data';
import type { CommMessage } from './messages-data';

export type CallPhase = 'idle' | 'ringing' | 'live' | 'ended';

export interface IncomingCallsApi {
  script: CallScript | null;
  phase: CallPhase;
  lineIdx: number;
  responseLines: string[];
  extraMessages: CommMessage[];
  answer: () => void;
  decline: () => void;
  next: () => void;
  choose: (choice: CallChoice) => void;
  hangup: () => void;
}

const RING_DELAY_MS = 25000;

export function useIncomingCalls(
  milestone: CallMilestone,
  enabled: boolean,
): IncomingCallsApi {
  const scripts = useMemo(() => buildIncomingCalls(milestone), [
    milestone.solvedCount,
    milestone.traceCount,
    milestone.finalUnlocked,
    milestone.sixthSolved,
  ]);
  const [idx, setIdx] = useState(0);
  const [phase, setPhase] = useState<CallPhase>('idle');
  const [lineIdx, setLineIdx] = useState(0);
  const [responseLines, setResponseLines] = useState<string[]>([]);
  const [extraMessages, setExtraMessages] = useState<CommMessage[]>([]);
  const timerRef = useRef<number | null>(null);

  const clearTimer = (): void => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => {
    if (!enabled || phase !== 'idle' || idx >= scripts.length) return undefined;
    timerRef.current = window.setTimeout(() => setPhase('ringing'), RING_DELAY_MS);
    return clearTimer;
  }, [enabled, phase, idx, scripts.length]);

  useEffect(() => clearTimer, []);

  const advanceQueue = useCallback((): void => {
    setIdx((i) => i + 1);
    setPhase('idle');
    setLineIdx(0);
    setResponseLines([]);
  }, []);

  const answer = useCallback((): void => {
    setPhase('live');
    setLineIdx(0);
  }, []);

  const decline = useCallback((): void => {
    const s = scripts[idx];
    if (s) {
      setExtraMessages((prev) => [
        ...prev,
        {
          id: `missed-${s.id}`,
          sender: s.from === '邝明' ? '邝明' : '系统',
          tag: `未接 · ${s.from}`,
          body: '（未接来电）线路已挂断。',
        },
      ]);
    }
    advanceQueue();
  }, [scripts, idx, advanceQueue]);

  const next = useCallback((): void => {
    setLineIdx((i) => i + 1);
  }, []);

  const choose = useCallback(
    (choice: CallChoice): void => {
      const s = scripts[idx];
      setResponseLines(choice.response);
      setPhase('ended');
      if (s) {
        setExtraMessages((prev) => [
          ...prev,
          {
            id: `call-${s.id}`,
            sender: s.from === '邝明' ? '邝明' : '系统',
            tag: `通话 · ${s.from}`,
            body: [...s.lines, `> ${choice.label}`, ...choice.response].join('\n'),
          },
        ]);
      }
    },
    [scripts, idx],
  );

  const hangup = useCallback((): void => {
    advanceQueue();
  }, [advanceQueue]);

  return {
    script: scripts[idx] ?? null,
    phase,
    lineIdx,
    responseLines,
    extraMessages,
    answer,
    decline,
    next,
    choose,
    hangup,
  };
}
