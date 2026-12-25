import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { readStartupPhase, retryStartup, subscribeStartup } from './startup-data';
import { startupConfig } from './startup-config';

function DataRecoveryPanel() {
  const phase = useSyncExternalStore(subscribeStartup, readStartupPhase, () => 'idle');
  const [showHelp, setShowHelp] = useState(false);
  useEffect(() => {
    function openHelp(event: MouseEvent) {
      const link = event.target instanceof Element
        ? event.target.closest('nav a,nav button,[role="navigation"] a,[role="navigation"] button')
        : null;
      if (link && /使用帮助|帮助中心|操作指南|使用指南/.test(link.textContent ?? '')) {
        setShowHelp(true);
      }
    }
    document.addEventListener('click', openHelp, true);
    return () => document.removeEventListener('click', openHelp, true);
  }, []);
  return (
    <section className="startup-recovery-panel" aria-label="业务数据状态" aria-busy={phase === 'retrying'}>
      {phase === 'failed' ? <p role="alert">暂时无法加载业务数据，请重试。</p> : <p role="status">正在重新加载业务数据。</p>}
      <button type="button" onClick={retryStartup} disabled={phase === 'retrying'}>重试加载数据</button>
      <button type="button" onClick={() => setShowHelp(open => !open)} aria-expanded={showHelp}>
        {showHelp ? '收起使用帮助' : '使用帮助'}
      </button>
      {showHelp && (
        <div>
          <ol>{startupConfig.steps.map(step => <li key={step}>{step}</li>)}</ol>
          <p>业务数据恢复后，可继续办理并查看保存的记录。</p>
        </div>
      )}
    </section>
  );
}

export function StartupRecovery({ children }: { children: ReactNode }) {
  const phase = useSyncExternalStore(subscribeStartup, readStartupPhase, () => 'idle');
  const host = useRef<HTMLDivElement>(null);
  const [target, setTarget] = useState<HTMLElement | null>(null);
  const active = phase !== 'idle';

  useLayoutEffect(() => {
    if (!active || !host.current) return;
    const shell = host.current;
    const anchor = document.createElement('div');
    anchor.className = 'startup-recovery-anchor';
    function place() {
      const main = shell.querySelector('main,[role="main"],#main');
      const parent = main?.closest('[aria-hidden="true"]') ? main.parentElement : main;
      const area = parent ?? shell;
      if (anchor.parentElement !== area) area.prepend(anchor);
    }
    place();
    setTarget(anchor);
    const observer = new MutationObserver(place);
    observer.observe(shell, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      anchor.remove();
      setTarget(null);
    };
  }, [active]);

  return (
    <div ref={host} style={{ display: 'contents' }}>
      {active && <style>{`
        .startup-recovery-anchor { display:block; min-width:0; max-width:100%; }
        .startup-recovery-panel { margin:12px; padding:16px; border:1px solid currentColor; border-radius:8px; overflow-wrap:anywhere; }
        .startup-recovery-panel p { margin:0 0 12px; }
        .startup-recovery-panel button { min-height:44px; margin:0 8px 6px 0; padding:8px 12px; border:1px solid currentColor; border-radius:6px; background:transparent; color:inherit; font:inherit; }
        .startup-recovery-panel button:disabled { opacity:.55; }
        .startup-recovery-panel ol { margin:10px 0 0; padding-inline-start:24px; list-style:decimal; }
      `}</style>}
      {children}
      {active && target && createPortal(<DataRecoveryPanel />, target)}
    </div>
  );
}
