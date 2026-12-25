import React, { useLayoutEffect, useRef, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@client/src/components/ui/dialog';
import { Button } from '@client/src/components/ui/button';
import { Cable, Unplug } from 'lucide-react';
import type { DeductionNodePublic, GameClue } from '@shared/api.interface';

interface EvidencePickerDialogProps {
  open: boolean;
  node: DeductionNodePublic | null;
  clues: GameClue[];
  initialSelected: string[];
  onOpenChange: (open: boolean) => void;
  onConfirm: (clueIds: string[]) => void;
}

interface Connection {
  clueId: string;
  port: number;
}

interface Wire {
  key: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

interface PatchBoardProps {
  clues: GameClue[];
  initialSelected: string[];
  maxCount: number;
  minCount: number;
  onConfirm: (clueIds: string[]) => void;
}

const ROW_H = 46;

const PatchBoard: React.FC<PatchBoardProps> = ({
  clues,
  initialSelected,
  maxCount,
  minCount,
  onConfirm,
}) => {
  const [connections, setConnections] = useState<Connection[]>(() =>
    initialSelected
      .filter((id) => clues.some((c) => c.id === id))
      .slice(0, maxCount)
      .map((clueId, i) => ({ clueId, port: i })),
  );
  const [activeClue, setActiveClue] = useState<string | null>(null);
  const [wires, setWires] = useState<Wire[]>([]);
  const boardRef = useRef<HTMLDivElement | null>(null);
  const clueRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const portRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const selected = connections.map((c) => c.clueId);

  useLayoutEffect(() => {
    const board = boardRef.current;
    if (!board) return undefined;
    const measure = (): void => {
      const base = board.getBoundingClientRect();
      const next: Wire[] = [];
      connections.forEach((conn) => {
        const a = clueRefs.current.get(conn.clueId);
        const b = portRefs.current[conn.port];
        if (!a || !b) return;
        const ra = a.getBoundingClientRect();
        const rb = b.getBoundingClientRect();
        next.push({
          key: `${conn.clueId}-${conn.port}`,
          x1: ra.right - base.left,
          y1: ra.top + ra.height / 2 - base.top,
          x2: rb.left - base.left,
          y2: rb.top + rb.height / 2 - base.top,
        });
      });
      setWires(next);
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [connections, clues]);

  const clickClue = (clueId: string): void => {
    const existing = connections.find((c) => c.clueId === clueId);
    if (existing) {
      setConnections((prev) => prev.filter((c) => c.clueId !== clueId));
      return;
    }
    setActiveClue((prev) => (prev === clueId ? null : clueId));
  };

  const clickPort = (port: number): void => {
    const occupied = connections.find((c) => c.port === port);
    if (occupied) {
      setConnections((prev) => prev.filter((c) => c.port !== port));
      return;
    }
    if (!activeClue || connections.length >= maxCount) return;
    setConnections((prev) => [...prev, { clueId: activeClue, port }]);
    setActiveClue(null);
  };

  const boardH = Math.max(clues.length, maxCount) * ROW_H;

  return (
    <div className="sc-patch">
      <p className="sc-evidence-hint">
        把左侧线索端子<strong>接线</strong>到右侧汇流端口：先点线索、再点端口；
        点已接线的端口或线索可拔线。至少 {minCount} 条、最多 {maxCount} 条。 当前
        <strong>{selected.length}</strong> 条。
      </p>
      {clues.length === 0 ? (
        <p className="sc-evidence-empty">线索本还是空的，先去现场勘验。</p>
      ) : (
        <div
          className="sc-patch-board"
          ref={boardRef}
          style={{ height: boardH }}
        >
          <svg className="sc-patch-wires" aria-hidden="true">
            {wires.map((w) => (
              <path
                key={w.key}
                d={`M ${w.x1} ${w.y1} C ${w.x1 + 46} ${w.y1}, ${w.x2 - 46} ${w.y2}, ${w.x2} ${w.y2}`}
                className="sc-patch-wire"
              />
            ))}
          </svg>
          <div className="sc-patch-col sc-patch-sources">
            {clues.map((clue) => {
              const patched = selected.includes(clue.id);
              return (
                <button
                  key={clue.id}
                  type="button"
                  ref={(el) => {
                    if (el) clueRefs.current.set(clue.id, el);
                    else clueRefs.current.delete(clue.id);
                  }}
                  className={`sc-patch-terminal ${patched ? 'is-patched' : ''} ${
                    activeClue === clue.id ? 'is-active' : ''
                  }`}
                  style={{ height: ROW_H }}
                  aria-pressed={patched}
                  aria-label={`线索端子：${clue.title}${patched ? '（已接线）' : ''}`}
                  onClick={() => clickClue(clue.id)}
                >
                  <span className="sc-patch-jack" aria-hidden="true" />
                  <span className="sc-patch-label">
                    <span className="sc-patch-title">{clue.title}</span>
                    <span className="sc-patch-meta">{clue.category}</span>
                  </span>
                </button>
              );
            })}
          </div>
          <div className="sc-patch-col sc-patch-bus">
            {Array.from({ length: maxCount }, (_, port) => {
              const conn = connections.find((c) => c.port === port);
              return (
                <button
                  key={port}
                  type="button"
                  ref={(el) => {
                    portRefs.current[port] = el;
                  }}
                  className={`sc-patch-port ${conn ? 'is-patched' : ''} ${
                    activeClue && !conn ? 'is-await' : ''
                  }`}
                  style={{ height: ROW_H }}
                  aria-label={
                    conn
                      ? `拔线：端口 ${port + 1}`
                      : `接线到端口 ${port + 1}`
                  }
                  onClick={() => clickPort(port)}
                >
                  <span className="sc-patch-jack" aria-hidden="true" />
                  <span className="sc-patch-port-id">BUS-{port + 1}</span>
                  {conn ? <Unplug className="sc-patch-port-icon" /> : <Cable className="sc-patch-port-icon" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
      <DialogFooter>
        <Button
          type="button"
          disabled={selected.length < minCount}
          onClick={() => onConfirm(selected)}
        >
          通电验证（{selected.length}）
        </Button>
      </DialogFooter>
    </div>
  );
};

const EvidencePickerDialog: React.FC<EvidencePickerDialogProps> = ({
  open,
  node,
  clues,
  initialSelected,
  onOpenChange,
  onConfirm,
}) => {
  if (!node) return null;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sc-portal sc-dialog sc-evidence-dialog">
        <DialogHeader>
          <span className="sc-kicker">接线板 · PATCH BOARD</span>
          <DialogTitle>{node.title}</DialogTitle>
          <DialogDescription>
            像接线员一样把证据接到推断汇流排，通电后验证结论。
          </DialogDescription>
        </DialogHeader>
        <PatchBoard
          clues={clues}
          initialSelected={initialSelected}
          minCount={node.minEvidence}
          maxCount={node.maxEvidence}
          onConfirm={(ids) => {
            onConfirm(ids);
            onOpenChange(false);
          }}
        />
      </DialogContent>
    </Dialog>
  );
};

export default EvidencePickerDialog;
