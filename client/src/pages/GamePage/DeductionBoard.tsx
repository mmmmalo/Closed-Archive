import React, { useMemo, useState } from 'react';
import { toast } from 'sonner';
import type { DeductionNodePublic, GameClue } from '@shared/api.interface';
import DeductionNodeCard from './DeductionNodeCard';
import EvidencePickerDialog from './EvidencePickerDialog';
import type { NodeDraft } from './deduction-types';

interface DeductionBoardProps {
  caseId: string;
  resetToken: number;
  nodes: DeductionNodePublic[];
  clues: GameClue[];
  misjudgments: number;
  hintsUsed: number;
  onSubmit: (nodeId: string, draft: NodeDraft) => Promise<boolean>;
  onHint: (nodeId: string) => Promise<void>;
}

const DRAFT_PREFIX = 'sealed_draft_';

function loadDrafts(
  nodes: DeductionNodePublic[],
  storageKey: string,
  caseId: string,
): Record<string, NodeDraft> {
  const base = buildDrafts(nodes);
  try {
    const prefix = `${DRAFT_PREFIX}${caseId}_`;
    for (let i = sessionStorage.length - 1; i >= 0; i -= 1) {
      const k = sessionStorage.key(i);
      if (k && k.startsWith(prefix) && k !== storageKey) {
        sessionStorage.removeItem(k);
      }
    }
    const raw = sessionStorage.getItem(storageKey);
    if (!raw) return base;
    const stored: unknown = JSON.parse(raw);
    if (typeof stored !== 'object' || stored === null) return base;
    const map = stored as Record<string, Partial<NodeDraft>>;
    for (const node of nodes) {
      if (node.locked) continue;
      const d = map[node.id];
      if (!d) continue;
      base[node.id] = {
        slots: { ...base[node.id].slots, ...(d.slots ?? {}) },
        order: Array.isArray(d.order) ? d.order : base[node.id].order,
        evidence: Array.isArray(d.evidence) ? d.evidence : base[node.id].evidence,
        note: typeof d.note === 'string' ? d.note : base[node.id].note,
      };
    }
    return base;
  } catch {
    return base;
  }
}

function saveDrafts(
  storageKey: string,
  drafts: Record<string, NodeDraft>,
): void {
  try {
    sessionStorage.setItem(storageKey, JSON.stringify(drafts));
  } catch {
    /* storage unavailable: draft lives in memory only */
  }
}

function buildDrafts(nodes: DeductionNodePublic[]): Record<string, NodeDraft> {
  const drafts: Record<string, NodeDraft> = {};
  for (const node of nodes) {
    drafts[node.id] = {
      slots: { ...node.values },
      order: [...node.order],
      evidence: [...node.evidence],
      note: node.note,
    };
  }
  return drafts;
}

const DeductionBoard: React.FC<DeductionBoardProps> = ({
  caseId,
  resetToken,
  nodes,
  clues,
  misjudgments,
  hintsUsed,
  onSubmit,
  onHint,
}) => {
  const storageKey = `${DRAFT_PREFIX}${caseId}_${resetToken}`;
  const [drafts, setDrafts] = useState<Record<string, NodeDraft>>(() =>
    loadDrafts(nodes, storageKey, caseId),
  );
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [hintingId, setHintingId] = useState<string | null>(null);
  const [evidenceNodeId, setEvidenceNodeId] = useState<string | null>(null);

  const cluesById = useMemo(
    () => new Map(clues.map((clue) => [clue.id, clue])),
    [clues],
  );

  const lockedCount = nodes.filter((node) => node.locked).length;
  const firstUnlockedIndex = nodes.findIndex((node) => !node.locked);
  const visibleNodes =
    firstUnlockedIndex === -1 ? nodes : nodes.slice(0, firstUnlockedIndex + 1);
  const evidenceNode = evidenceNodeId
    ? nodes.find((node) => node.id === evidenceNodeId) ?? null
    : null;

  const updateDraft = (nodeId: string, next: NodeDraft): void => {
    setDrafts((prev) => {
      const nextDrafts = { ...prev, [nodeId]: next };
      saveDrafts(storageKey, nextDrafts);
      return nextDrafts;
    });
  };

  const handleSubmit = async (nodeId: string): Promise<void> => {
    const node = nodes.find((item) => item.id === nodeId);
    const draft = drafts[nodeId];
    if (!node || !draft) return;
    if (
      node.kind === 'choice' &&
      node.slots.some((slot) => !draft.slots[slot.id])
    ) {
      toast.error('请先把所有结论槽填完。');
      return;
    }
    setSubmittingId(nodeId);
    try {
      await onSubmit(nodeId, draft);
    } finally {
      setSubmittingId(null);
    }
  };

  const handleHint = async (nodeId: string): Promise<void> => {
    setHintingId(nodeId);
    try {
      await onHint(nodeId);
    } finally {
      setHintingId(null);
    }
  };

  return (
    <div className="sc-panel">
      <div className="sc-panel-heading">
        <span className="sc-kicker">DEDUCTION BOARD</span>
        <h2>推理板</h2>
        <p className="sc-panel-desc">
          填写结论并挂上能支撑它的证据。结论与证据同时成立，推理才会锁定；错误只会影响评级，不会卡关。
        </p>
        <div className="sc-board-stats">
          <span>
            已成立 <strong>{lockedCount}</strong> / {nodes.length}
          </span>
          <span>
            误判 <strong>{misjudgments}</strong>
          </span>
          <span>
            提示 <strong>{hintsUsed}</strong>
          </span>
        </div>
      </div>

      <div className="sc-node-list">
        {visibleNodes.map((node, index) => (
          <DeductionNodeCard
            key={node.id}
            node={node}
            index={index}
            draft={
              drafts[node.id] ?? {
                slots: {},
                order: node.order,
                evidence: [],
                note: '',
              }
            }
            cluesById={cluesById}
            submitting={submittingId === node.id}
            hinting={hintingId === node.id}
            onChange={(next) => updateDraft(node.id, next)}
            onSubmit={() => void handleSubmit(node.id)}
            onHint={() => void handleHint(node.id)}
            onOpenEvidence={() => setEvidenceNodeId(node.id)}
          />
        ))}
      </div>

      {visibleNodes.length < nodes.length ? (
        <p className="sc-board-gate-note">
          下一推理将在当前结论成立并验证通过后解锁。
        </p>
      ) : null}

      <EvidencePickerDialog
        open={evidenceNodeId !== null}
        node={evidenceNode}
        clues={clues}
        initialSelected={
          evidenceNodeId ? drafts[evidenceNodeId]?.evidence ?? [] : []
        }
        onOpenChange={(open) => {
          if (!open) setEvidenceNodeId(null);
        }}
        onConfirm={(ids) => {
          if (!evidenceNodeId) return;
          const draft = drafts[evidenceNodeId];
          if (!draft) return;
          updateDraft(evidenceNodeId, { ...draft, evidence: ids });
        }}
      />
    </div>
  );
};

export default DeductionBoard;
