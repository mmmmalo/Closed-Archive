import React from 'react';
import {
  Check,
  Eye,
  EyeOff,
  FlaskConical,
  Lock,
  ScanSearch,
} from 'lucide-react';
import { Button } from '@client/src/components/ui/button';
import type { GameClue, GameInteraction } from '@shared/api.interface';
import { isCrossCaseReady } from './cross-case';

interface PartPanelProps {
  selectedPartId: string;
  partName: string;
  partZone: string | null;
  interactions: GameInteraction[];
  clueMap: Map<string, GameClue>;
  explode: number;
  pendingId: string | null;
  revealAfterExplode: boolean;
  readyCaseIds: ReadonlySet<string>;
  isHidden: boolean;
  onToggleHidden: () => void;
  onInspect: (interaction: GameInteraction) => void;
  onOpenClue: (clue: GameClue) => void;
}

const PartPanel: React.FC<PartPanelProps> = ({
  selectedPartId,
  partName,
  partZone,
  interactions,
  clueMap,
  explode,
  pendingId,
  revealAfterExplode,
  readyCaseIds,
  isHidden,
  onToggleHidden,
  onInspect,
  onOpenClue,
}) => {
  const crossVisible = interactions.filter((item) =>
    isCrossCaseReady(item, readyCaseIds),
  );
  const visibleInteractions = revealAfterExplode
    ? crossVisible.filter(
        (item) => item.found || explode + 0.5 >= item.minExplode * 100,
      )
    : crossVisible;
  const hiddenCount = crossVisible.length - visibleInteractions.length;
  const hasLockedByExplode = revealAfterExplode
    ? hiddenCount > 0
    : crossVisible.some(
        (item) => !item.found && explode + 0.5 < item.minExplode * 100,
      );

  const handleClick = (interaction: GameInteraction): void => {
    if (interaction.found) {
      const clue = clueMap.get(interaction.id);
      if (clue) onOpenClue(clue);
      return;
    }
    onInspect(interaction);
  };

  return (
    <div className="sc-panel">
      <div className="sc-panel-heading">
        <div className="sc-panel-top">
          <span className="sc-kicker">
            {selectedPartId === 'ENV' ? '现场调查' : '部位勘验'}
          </span>
          {selectedPartId !== 'ENV' ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className={`sc-hide-part-btn ${isHidden ? 'is-hidden' : ''}`}
              aria-pressed={isHidden}
              onClick={onToggleHidden}
            >
              {isHidden ? (
                <EyeOff aria-hidden="true" />
              ) : (
                <Eye aria-hidden="true" />
              )}
              {isHidden ? '显示部件' : '隐藏部件'}
            </Button>
          ) : null}
        </div>
        <h2>{partName}</h2>
        {partZone ? (
          <span className={`sc-zone-tag ${isHidden ? 'is-hidden' : ''}`}>
            {partZone}
            {isHidden ? ' · 已隐藏' : ''}
          </span>
        ) : null}
        <p className="sc-panel-desc">
          {selectedPartId === 'ENV'
            ? revealAfterExplode
              ? '推动下方「拆解」滑杆，拆解后才会显露可勘验的现场记录。'
              : '车库、遗物与店铺周边，往往藏着比车里更多的答案。'
            : revealAfterExplode
              ? '拆解后才会显露该部位的可勘验痕迹；点击显露的勘验点查看细节。'
              : '点击可勘验点查看痕迹；部分痕迹需要继续拆解才会显露。'}
        </p>
      </div>

      {crossVisible.length === 0 ? (
        <div className="sc-empty">
          <ScanSearch aria-hidden="true" />
          <p>此处没有发现可勘验的痕迹。</p>
          <span>换个部位，或继续拆解。</span>
        </div>
      ) : visibleInteractions.length === 0 ? (
        <div className="sc-empty">
          <Lock aria-hidden="true" />
          <p>尚未显露可勘验的痕迹。</p>
          <span>继续推动底部「拆解」滑杆，拆开后再检查。</span>
        </div>
      ) : (
        <div className="sc-interaction-list">
          {visibleInteractions.map((interaction) => {
            const missingDeps = interaction.requires.some(
              (id) => !clueMap.has(id),
            );
            const needMoreExplode =
              !interaction.found &&
              explode + 0.5 < interaction.minExplode * 100;
            const disabled =
              Boolean(pendingId) ||
              (!interaction.found && (missingDeps || needMoreExplode));
            const pending = pendingId === interaction.id;
            return (
              <div key={interaction.id} className="sc-interaction-wrap">
                <Button
                  type="button"
                  variant="ghost"
                  className={`sc-interaction ${
                    interaction.found ? 'is-found' : ''
                  } ${interaction.kind === 'experiment' ? 'is-experiment' : ''}`}
                  disabled={disabled}
                  onClick={() => handleClick(interaction)}
                >
                  <span className="sc-interaction-mark" aria-hidden="true">
                    {pending ? (
                      <span className="sc-mini-spinner" />
                    ) : interaction.found ? (
                      <Check />
                    ) : disabled ? (
                      <Lock />
                    ) : interaction.kind === 'experiment' ? (
                      <FlaskConical />
                    ) : (
                      <ScanSearch />
                    )}
                  </span>
                  <span className="sc-interaction-body">
                    <span className="sc-interaction-label">
                      {interaction.label}
                    </span>
                    <span className="sc-interaction-meta">
                      {pending
                        ? '勘验中…'
                        : interaction.found
                          ? '已记录 · 点击回看'
                          : missingDeps
                            ? '需要先完成其他勘验'
                            : needMoreExplode
                              ? `需拆解至 ${Math.round(interaction.minExplode * 100)}%`
                              : interaction.kind === 'experiment'
                                ? '结构实验 · 可执行'
                                : '可勘验'}
                    </span>
                  </span>
                  <span className="sc-interaction-cat">
                    {interaction.category}
                  </span>
                </Button>
              </div>
            );
          })}
        </div>
      )}

      {hasLockedByExplode ? (
        <p className="sc-panel-tip">
          {revealAfterExplode
            ? `还有 ${hiddenCount} 处痕迹尚未显露，继续推动底部的「拆解」滑杆。`
            : '继续推动底部的「拆解」滑杆，会露出更多内部结构。'}
        </p>
      ) : null}
    </div>
  );
};

export default PartPanel;
