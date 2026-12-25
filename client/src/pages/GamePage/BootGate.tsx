import React, { useEffect, useRef, useState } from 'react';
import { Fingerprint } from 'lucide-react';
import { Button } from '@client/src/components/ui/button';
import { Input } from '@client/src/components/ui/input';

type BootPhase = 'boot' | 'password' | 'done';

interface BootLine {
  text: string;
  tone: 'ok' | 'dim' | 'warn' | 'plain';
}

const BOOT_STORAGE_KEY = 'sealed_booted';
const BOOT_PASSWORD = '0-7';
const LINE_INTERVAL_MS = 150;
const DONE_HOLD_MS = 700;

const BOOT_LINES: BootLine[] = [
  { text: 'FEI TERMINAL BIOS v0.7.3 — FIELD DIVISION INTERFACE', tone: 'plain' },
  { text: 'MEM CHECK 640K ................................ OK', tone: 'ok' },
  { text: 'PHOSPHOR CRT 80x25 ............................ OK', tone: 'ok' },
  { text: 'MOUNT /ARCHIVE ................................ READ ONLY', tone: 'dim' },
  { text: 'LOAD MODULE: fdx.audit ........................ OK', tone: 'ok' },
  { text: 'LOAD MODULE: fdx.geometry ..................... OK', tone: 'ok' },
  { text: 'LOAD MODULE: fdx.deduction .................... OK', tone: 'ok' },
  { text: 'DECRYPT VOLUME: sealed_layer .................. OK', tone: 'ok' },
  { text: 'VERIFY OPERATOR BADGE ......................... PENDING', tone: 'warn' },
  { text: 'CLEARANCE: TRACE / MEMORY FRAGMENTS ........... SEALED', tone: 'dim' },
  { text: 'LINK: CASE ARCHIVE (6 FILES) .................. READY', tone: 'ok' },
  { text: 'SESSION LOG: NO PRIOR ENTRIES FOUND', tone: 'dim' },
  { text: 'OPERATOR 0-7 — 记忆清除已完成，欢迎回到档案室', tone: 'plain' },
  { text: '自检完成。请在终端输入工牌口令。', tone: 'warn' },
];

const BOOT_LINE_TONES: Record<BootLine['tone'], string> = {
  ok: 'is-ok',
  dim: 'is-dim',
  warn: 'is-warn',
  plain: '',
};

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function readBooted(): boolean {
  try {
    return window.sessionStorage.getItem(BOOT_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function persistBooted(): void {
  try {
    window.sessionStorage.setItem(BOOT_STORAGE_KEY, '1');
  } catch {
    // 存储不可用时仅本次会话内存态生效，不阻塞进入档案室
  }
}

const SCRAMBLE_CHARS = 'ABCDEF0123456789#/\\<>*';

const ScrambleTitle: React.FC<{ text: string; reduced: boolean }> = ({
  text,
  reduced,
}) => {
  const [display, setDisplay] = useState<string>(() =>
    reduced ? text : '',
  );
  useEffect(() => {
    if (reduced) {
      setDisplay(text);
      return undefined;
    }
    let frame = 0;
    const total = 26;
    const timer = window.setInterval(() => {
      frame += 1;
      const resolved = Math.floor((frame / total) * text.length);
      let out = '';
      for (let i = 0; i < text.length; i += 1) {
        const ch = text[i];
        if (ch === ' ' || i < resolved) out += ch;
        else
          out +=
            SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
      }
      setDisplay(out);
      if (frame >= total) {
        setDisplay(text);
        window.clearInterval(timer);
      }
    }, 40);
    return () => window.clearInterval(timer);
  }, [text, reduced]);
  return <span aria-label={text}>{display || text}</span>;
};

const BootGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [reducedMotion] = useState<boolean>(() => prefersReducedMotion());
  const [phase, setPhase] = useState<BootPhase>(() =>
    readBooted() ? 'done' : 'boot',
  );
  const [visibleCount, setVisibleCount] = useState<number>(() =>
    prefersReducedMotion() ? BOOT_LINES.length : 0,
  );
  const [passwordValue, setPasswordValue] = useState<string>('');
  const [errorCount, setErrorCount] = useState<number>(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (phase !== 'boot' || reducedMotion) return undefined;
    if (visibleCount >= BOOT_LINES.length) return undefined;
    const timer = window.setTimeout(
      () => setVisibleCount((count) => count + 1),
      LINE_INTERVAL_MS,
    );
    return () => window.clearTimeout(timer);
  }, [phase, visibleCount, reducedMotion]);

  useEffect(() => {
    if (phase !== 'boot' || visibleCount < BOOT_LINES.length) return undefined;
    const timer = window.setTimeout(
      () => setPhase('password'),
      reducedMotion ? 400 : DONE_HOLD_MS,
    );
    return () => window.clearTimeout(timer);
  }, [phase, visibleCount, reducedMotion]);

  useEffect(() => {
    if (phase !== 'password') return;
    inputRef.current?.focus();
  }, [phase]);

  if (phase === 'done') {
    return <>{children}</>;
  }

  if (phase === 'boot') {
    const total = BOOT_LINES.length;
    const percent = Math.round((visibleCount / total) * 100);
    const lines = BOOT_LINES.slice(0, visibleCount);
    const isComplete = visibleCount >= total;
    return (
      <div className="sealed-app boot-gate">
        <section
          className="boot-screen boot-cine"
          aria-label="FEI 接线终端开机自检"
        >
          <div className="boot-crt" aria-hidden="true" />
          <div className="boot-scan" aria-hidden="true" />
          <header className="boot-head">
            <span className="sc-kicker">FEI TERMINAL · SECURE BOOT</span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="boot-skip"
              aria-label="跳过开机动画"
              onClick={() => setPhase('password')}
            >
              跳过
            </Button>
          </header>
          <div className="boot-hero">
            <div className="boot-emblem" aria-hidden="true">
              <span className="boot-ring boot-ring-a" />
              <span className="boot-ring boot-ring-b" />
              <Fingerprint className="boot-emblem-icon" />
              <span className="boot-bracket boot-bracket-tl" />
              <span className="boot-bracket boot-bracket-tr" />
              <span className="boot-bracket boot-bracket-bl" />
              <span className="boot-bracket boot-bracket-br" />
            </div>
            <div className="boot-hero-text">
              <span className="sc-kicker">FIELD DIVISION INTERFACE</span>
              <h1 className="boot-title">
                <ScrambleTitle
                  text="FEI // 密封层档案终端"
                  reduced={reducedMotion}
                />
              </h1>
              <span className="boot-sub">
                联邦档案局 · 特工接入协议 v0.7 · OPERATOR 0-7
              </span>
            </div>
          </div>
          <div className="boot-mid">
          <div className="boot-log" aria-label="开机自检日志">
            {lines.map((line, index) => (
              <p
                key={line.text}
                className={`boot-line ${BOOT_LINE_TONES[line.tone]}`}
              >
                {line.text}
                {index === lines.length - 1 && !isComplete ? (
                  <span className="boot-cursor" aria-hidden="true" />
                ) : null}
              </p>
            ))}
            {isComplete ? (
              <p className="boot-line is-ok">
                自检完成
                <span className="boot-cursor" aria-hidden="true" />
              </p>
            ) : null}
          </div>
          <aside className="boot-hud" aria-hidden="true">
            <div className="boot-hud-block">
              <span className="boot-hud-label">BIOMETRIC</span>
              <span className="boot-bio" />
            </div>
            <div className="boot-hud-block">
              <span className="boot-hud-label">SAT-UPLINK</span>
              <span className="boot-uplink">
                <i />
                <i />
                <i />
                <i />
              </span>
            </div>
            <div className={`boot-stamp${percent >= 70 ? ' is-on' : ''}`}>
              CLEARANCE
              <strong>0-7</strong>
            </div>
          </aside>
          </div>
          <div className="boot-progress-row">
            <div
              className="boot-progress"
              role="progressbar"
              aria-label="开机自检进度"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent}
            >
              <div
                className="boot-progress-fill"
                style={{ width: `${percent}%` }}
              />
            </div>
            <span
              className="boot-progress-meta"
              role="status"
              aria-live="polite"
            >
              SELF-CHECK {percent}% · {visibleCount}/{total}
            </span>
          </div>
        </section>
      </div>
    );
  }

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (passwordValue.trim() === BOOT_PASSWORD) {
      persistBooted();
      setPhase('done');
      return;
    }
    setErrorCount((count) => count + 1);
    setPasswordValue('');
    inputRef.current?.focus();
  };

  return (
    <div className="sealed-app boot-gate">
      <section className="boot-screen boot-auth" aria-label="工牌口令验证">
        <header className="boot-head">
          <span className="sc-kicker">FEI TERMINAL · OPERATOR VERIFY</span>
          <span className="boot-head-id">OPERATOR 0-7</span>
        </header>
        <div className="boot-auth-body">
          <h1 className="boot-auth-title">访问受限 · 需要工牌口令</h1>
          <p className="boot-auth-text">
            FEI 档案室终端仅向在册特工开放。请出示工牌，并在下方输入工牌编号。
          </p>
          <p className="boot-badge" aria-label="工牌编号 0-7">
            <span className="boot-badge-label">BADGE / 工牌 · FEI</span>
            <strong className="boot-badge-id">0-7</strong>
          </p>
          <p className="boot-badge-goal">
            <span>目标</span>
            查清密室命案 · 揭穿 FEI 的说法 · 逃出档案室
          </p>
          <form className="boot-form" onSubmit={handleSubmit}>
            <label className="boot-label" htmlFor="boot-password-input">
              口令
            </label>
            <div className="boot-form-row">
              <Input
                id="boot-password-input"
                ref={inputRef}
                className="boot-input"
                type="text"
                inputMode="text"
                autoComplete="off"
                spellCheck={false}
                placeholder="X-X"
                aria-invalid={errorCount > 0}
                aria-describedby="boot-password-hint"
                value={passwordValue}
                onChange={(event) => setPasswordValue(event.target.value)}
              />
              <Button type="submit" className="boot-submit">
                验证
              </Button>
            </div>
          </form>
          <p id="boot-password-hint" className="boot-hint">
            口令提示：工牌上的编号（含连字符）
          </p>
          {errorCount > 0 ? (
            <p className="boot-error" role="alert">
              口令错误 · 访问拒绝
              <span className="boot-error-count">
                （第 {errorCount} 次尝试）
              </span>
            </p>
          ) : null}
          {errorCount >= 3 ? (
            <p className="boot-warn">
              上级提醒：0-7，工牌就挂在你胸前。不要反复试错——记忆清除室的灯还亮着，别让它为你再开一次。
            </p>
          ) : null}
        </div>
        <footer className="boot-foot">
          <span>SESSION: UNVERIFIED</span>
          <span>FEI ARCHIVE 0-7</span>
        </footer>
      </section>
    </div>
  );
};

export default BootGate;
