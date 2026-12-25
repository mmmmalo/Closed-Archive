import React, { useEffect, useState } from 'react';
import { Button } from '@client/src/components/ui/button';

interface EntrySplashProps {
  onDone: () => void;
}

const ENTRY_LINES: string[] = [
  'HANDSHAKE /SEALED_LAYER ............ OK',
  'OPERATOR BADGE 0-7 ................. ACCEPTED',
  'MOUNT DESKTOP /FEI-OS .............. OK',
  'LOAD ASSIST MODULE ................. OK',
];

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

const EntrySplash: React.FC<EntrySplashProps> = ({ onDone }) => {
  const [reduced] = useState<boolean>(() => prefersReducedMotion());
  const [visible, setVisible] = useState<number>(() =>
    prefersReducedMotion() ? ENTRY_LINES.length : 0,
  );

  useEffect(() => {
    if (visible >= ENTRY_LINES.length) return undefined;
    const timer = window.setTimeout(
      () => setVisible((count) => count + 1),
      reduced ? 60 : 260,
    );
    return () => window.clearTimeout(timer);
  }, [visible, reduced]);

  useEffect(() => {
    if (visible < ENTRY_LINES.length) return undefined;
    const timer = window.setTimeout(onDone, reduced ? 300 : 900);
    return () => window.clearTimeout(timer);
  }, [visible, reduced, onDone]);

  return (
    <div className="os-entry" role="status" aria-label="FEI 系统进入画面">
      <div className="os-entry-core">
        <span className="os-entry-kicker">FIELD DIVISION INTERFACE</span>
        <h1 className="os-entry-logo">FEI</h1>
        <span className="os-entry-sub">联邦档案局 · 密封层档案终端</span>
        <div className="os-entry-log" aria-hidden="true">
          {ENTRY_LINES.slice(0, visible).map((line) => (
            <p key={line} className="os-entry-line">
              {line}
            </p>
          ))}
        </div>
        <div className="os-entry-bar" aria-hidden="true">
          <span className="os-entry-bar-fill" />
        </div>
        <span className="os-entry-meta">SYSTEM ENTRY · OPERATOR 0-7</span>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="os-entry-skip"
        aria-label="跳过进入画面"
        onClick={onDone}
      >
        跳过
      </Button>
    </div>
  );
};

export default EntrySplash;
