import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Lightbulb,
  Plus,
  X,
} from 'lucide-react';
import { Button } from '@client/src/components/ui/button';
import { Textarea } from '@client/src/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@client/src/components/ui/select';
import type { DeductionNodePublic, GameClue } from '@shared/api.interface';
import type { NodeDraft } from './deduction-types';

interface DeductionNodeCardProps {
  node: DeductionNodePublic;
  index: number;
  draft: NodeDraft;
  cluesById: Map<string, GameClue>;
  submitting: boolean;
  hinting: boolean;
  onChange: (next: NodeDraft) => void;
  onSubmit: () => void;
  onHint: () => void;
  onOpenEvidence: () => void;
}

const FEEDBACK_TONES: Record<string, string> = {
  ok: 'is-ok',
  weak: 'is-weak',
  wrong: 'is-wrong',
};

const DeductionNodeCard: React.FC<DeductionNodeCardProps> = ({
  node,
  index,
  draft,
  cluesById,
  submitting,
  hinting,
  onChange,
  onSubmit,
  onHint,
  onOpenEvidence,
}) => {
  const [dragId, setDragId] = useState<string | null>(null);

  const setSlot = (slotId: string, value: string): void => {
    onChange({ ...draft, slots: { ...draft.slots, [slotId]: value } });
  };

  const swapOrder = (from: number, to: number): void => {
    if (to < 0 || to >= draft.order.length || from === to) return;
    const next = [...draft.order];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onChange({ ...draft, order: next });
  };

  const moveToId = (sourceId: string, targetId: string): void => {
    if (sourceId === targetId) return;
    const next = draft.order.filter((id) => id !== sourceId);
    const targetIndex = next.indexOf(targetId);
    if (targetIndex < 0) return;
    next.splice(targetIndex, 0, sourceId);
    onChange({ ...draft, order: next });
  };

  const removeEvidence = (clueId: string): void => {
    onChange({
      ...draft,
      evidence: draft.evidence.filter((id) => id !== clueId),
    });
  };

  const labelOf = (itemId: string): string =>
    node.orderItems.find((item) => item.id === itemId)?.label ?? itemId;

  const hintsLeft = node.hintTotal - node.hintsRevealed.length;

  return (
    <article
      className={`sc-node ${node.locked ? 'is-locked' : ''}`}
      aria-label={`推理节点 ${index + 1}：${node.title}`}
    >
      <header className="sc-node-head">
        <div className="sc-node-title">
          <span className="sc-node-no">{String(index + 1).padStart(2, '0')}</span>
          <div>
            <h3>{node.title}</h3>
            <p>{node.prompt}</p>
          </div>
        </div>
        {node.locked ? (
          <span className="sc-node-seal">
            <Check aria-hidden="true" />
            推理成立
          </span>
        ) : null}
      </header>

      {node.kind === 'choice' ? (
        <div className="sc-node-slots">
          {node.slots.map((slot) => (
            <div key={slot.id} className="sc-field">
              <label htmlFor={`slot-${node.id}-${slot.id}`} className="sc-field-label">
                {slot.label}
              </label>
              <Select
                value={draft.slots[slot.id] ?? ''}
                onValueChange={(value) => setSlot(slot.id, value)}
                disabled={node.locked}
              >
                <SelectTrigger
                  id={`slot-${node.id}-${slot.id}`}
                  className="sc-select-trigger"
                  aria-label={slot.label}
                >
                  <SelectValue placeholder="选择结论" />
                </SelectTrigger>
                <SelectContent className="sc-portal sc-select-content">
                  {slot.options.map((option) => (
                    <SelectItem
                      key={option}
                      value={option}
                      className="sc-select-item"
                    >
                      {option}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ))}
        </div>
      ) : (
        <div className="sc-order-wrap">
          <p className="sc-order-tip">按住条目拖动，或用右侧箭头调整先后顺序。</p>
          <ol className="sc-order-list">
            {draft.order.map((itemId, itemIndex) => {
              const label = labelOf(itemId);
              return (
                <li
                  key={itemId}
                  className={`sc-order-item ${dragId === itemId ? 'is-dragging' : ''}`}
                  draggable={!node.locked}
                  onDragStart={(event) => {
                    setDragId(itemId);
                    event.dataTransfer.effectAllowed = 'move';
                    event.dataTransfer.setData('text/plain', itemId);
                  }}
                  onDragOver={(event) => {
                    if (!node.locked) event.preventDefault();
                  }}
                  onDrop={(event) => {
                    event.preventDefault();
                    const source =
                      event.dataTransfer.getData('text/plain') || dragId;
                    if (source) moveToId(source, itemId);
                    setDragId(null);
                  }}
                  onDragEnd={() => setDragId(null)}
                >
                  <span className="sc-order-index">{itemIndex + 1}</span>
                  <span className="sc-order-label">{label}</span>
                  <span className="sc-order-actions">
                    <button
                      type="button"
                      className="sc-order-btn"
                      aria-label={`上移：${label}`}
                      disabled={node.locked || itemIndex === 0}
                      onClick={() => swapOrder(itemIndex, itemIndex - 1)}
                    >
                      <ArrowUp aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="sc-order-btn"
                      aria-label={`下移：${label}`}
                      disabled={
                        node.locked || itemIndex === draft.order.length - 1
                      }
                      onClick={() => swapOrder(itemIndex, itemIndex + 1)}
                    >
                      <ArrowDown aria-hidden="true" />
                    </button>
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      )}

      <div className="sc-field sc-evidence-field">
        <div className="sc-evidence-head">
          <span className="sc-field-label">
            支撑证据（至少 {node.minEvidence} 条关键证据）
          </span>
          {!node.locked ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="sc-link-btn"
              aria-label={`选择证据：${node.title}`}
              onClick={onOpenEvidence}
            >
              <Plus aria-hidden="true" />
              选择证据
            </Button>
          ) : null}
        </div>
        {draft.evidence.length === 0 ? (
          <p className="sc-evidence-placeholder">还没有挂接证据。</p>
        ) : (
          <div className="sc-evidence-chips">
            {draft.evidence.map((clueId) => {
              const clue = cluesById.get(clueId);
              const title = clue?.title ?? clueId;
              return (
                <span key={clueId} className="sc-evidence-chip">
                  <span>{title}</span>
                  {!node.locked ? (
                    <button
                      type="button"
                      className="sc-chip-remove"
                      aria-label={`移除证据：${title}`}
                      onClick={() => removeEvidence(clueId)}
                    >
                      <X aria-hidden="true" />
                    </button>
                  ) : null}
                </span>
              );
            })}
          </div>
        )}
      </div>

      <div className="sc-field">
        <label htmlFor={`note-${node.id}`} className="sc-field-label">
          推理笔记（选填，不计分）
        </label>
        <Textarea
          id={`note-${node.id}`}
          className="sc-note"
          value={draft.note}
          maxLength={500}
          disabled={node.locked}
          placeholder="写下你的推导过程，方便自己回看。"
          onChange={(event) =>
            onChange({ ...draft, note: event.target.value })
          }
        />
      </div>

      {node.hintsRevealed.length > 0 ? (
        <div className="sc-hints" role="note">
          <span className="sc-hints-title">
            <Lightbulb aria-hidden="true" />
            已揭示的提示
          </span>
          <ul>
            {node.hintsRevealed.map((hint, hintIndex) => (
              <li key={hint}>{hint}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {node.lastFeedback ? (
        <div
          className={`sc-feedback ${
            FEEDBACK_TONES[node.lastVerdict ?? ''] ?? ''
          }`}
          role="status"
        >
          {node.lastFeedback}
        </div>
      ) : null}

      {!node.locked ? (
        <div className="sc-node-actions">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="sc-hint-btn"
            aria-label={`获取提示：${node.title}`}
            disabled={submitting || hinting || hintsLeft <= 0}
            onClick={onHint}
          >
            <Lightbulb aria-hidden="true" />
            {hinting
              ? '正在调取提示…'
              : hintsLeft <= 0
                ? '没有更多提示'
                : `获取提示（${node.hintsRevealed.length}/${node.hintTotal}）`}
          </Button>
          <Button
            type="button"
            size="sm"
            className="sc-submit-btn"
            aria-label={`校验推理：${node.title}`}
            disabled={submitting || hinting}
            onClick={onSubmit}
          >
            {submitting ? '正在校验…' : '校验推理'}
          </Button>
        </div>
      ) : null}
    </article>
  );
};

export default DeductionNodeCard;
