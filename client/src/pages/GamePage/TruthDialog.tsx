import React from 'react';
import { Play } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@client/src/components/ui/dialog';
import { Button } from '@client/src/components/ui/button';
import TypewriterText from './TypewriterText';
import type {
  GameCaseInfo,
  GameProgressInfo,
  GameThreadFragmentPublic,
  GameThreadOverview,
  GameTruth,
} from '@shared/api.interface';

interface TruthDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  meta: GameCaseInfo | null;
  truth: GameTruth | null;
  rating: GameProgressInfo['rating'];
  progress: GameProgressInfo | null;
  threadFragment: GameThreadFragmentPublic | null;
  threadOverview: GameThreadOverview | null;
  onReplay: () => void;
  onOpenFinal: () => void;
  onOpenSixthFinal: () => void;
  onResetRequest: () => void;
  onBack: () => void;
}

const RATING_LABELS: Record<string, string> = {
  S: '无懈可击',
  A: '逻辑成立',
  B: '勉强结案',
};

const TruthDialog: React.FC<TruthDialogProps> = ({
  open,
  onOpenChange,
  meta,
  truth,
  rating,
  progress,
  threadFragment,
  threadOverview,
  onReplay,
  onOpenFinal,
  onOpenSixthFinal,
  onResetRequest,
  onBack,
}) => {
  if (!truth || !meta) return null;
  const remainingMemories = threadOverview
    ? threadOverview.totalCases - threadOverview.memoryCount
    : null;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sc-portal sc-dialog sc-truth-dialog">
        <DialogHeader>
          <span className="sc-kicker">CASE CLOSED · 第 {meta.index} 案</span>
          <DialogTitle>{meta.title} · 结案报告</DialogTitle>
          <DialogDescription>
            {progress ? `误判 ${progress.misjudgments} 次 · 提示 ${progress.hintsUsed} 次` : ''}
          </DialogDescription>
        </DialogHeader>

        {rating ? (
          <div className={`sc-rating sc-rating-${rating.toLowerCase()}`}>
            <span className="sc-rating-letter">{rating}</span>
            <span className="sc-rating-text">
              <strong>{RATING_LABELS[rating]}</strong>
              <span>评级只由误判与提示次数决定，不影响结案。</span>
            </span>
          </div>
        ) : null}

        {progress ? (
          <div className="sc-truth-stats" aria-label="结案统计">
            <div className="sc-truth-stat">
              <span className="sc-truth-stat-value">
                {progress.foundClues}/{progress.totalClues}
              </span>
              <span className="sc-truth-stat-label">线索发现</span>
            </div>
            <div className="sc-truth-stat">
              <span className="sc-truth-stat-value">{progress.misjudgments}</span>
              <span className="sc-truth-stat-label">误判次数</span>
            </div>
            <div className="sc-truth-stat">
              <span className="sc-truth-stat-value">{progress.hintsUsed}</span>
              <span className="sc-truth-stat-label">提示使用</span>
            </div>
            <div className="sc-truth-stat">
              <span className="sc-truth-stat-value">{rating ?? '—'}</span>
              <span className="sc-truth-stat-label">最终评级</span>
            </div>
          </div>
        ) : null}

        <TypewriterText className="sc-dialog-copy" text={truth.summary} />

        <div className="sc-truth-timeline">
          <span className="sc-kicker">真相时间线</span>
          <ol>
            {truth.timeline.map((step) => (
              <li key={`${step.time}-${step.title}`}>
                <span className="sc-truth-time">{step.time}</span>
                <span className="sc-truth-body">
                  <strong>{step.title}</strong>
                  <span>{step.text}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>

        {threadFragment?.memory && threadFragment.trace ? (
          <section className="sc-truth-thread" aria-label="本案暗线残片">
            <span className="sc-kicker">HIDDEN THREAD · 第 {meta.index} 案</span>
            <div className="sc-truth-trace">
              <strong>{threadFragment.traceTitle}</strong>
              <p>{threadFragment.trace}</p>
            </div>
            <blockquote className="sc-truth-memory">
              <strong>{threadFragment.memoryTitle}</strong>
              <p>{threadFragment.memory}</p>
            </blockquote>
          </section>
        ) : null}

        {threadOverview?.finalUnlocked && threadOverview.ending ? (
          <div className="sc-truth-final-call">
            <span className="sc-kicker">FINAL ARCHIVE UNLOCKED</span>
            <p>五份卷宗已全部归档。档案室最里面那扇门，现在可以打开了。</p>
          </div>
        ) : (
          <p className="sc-dialog-note">
            {remainingMemories !== null && remainingMemories > 0
              ? `卷宗已归档。还有 ${remainingMemories} 枚记忆残片未回收——它们藏在其他卷宗的结案页里。`
              : '卷宗已归档。可以回到三维现场按时间线逐步还原，或重新侦办本案刷新评级。'}
          </p>
        )}

        <DialogFooter className="sc-truth-actions">
          <Button type="button" variant="outline" onClick={onBack}>
            返回档案室
          </Button>
          <Button type="button" variant="outline" onClick={onResetRequest}>
            重新侦办
          </Button>
          {meta.index === 6 && threadOverview?.sixthSolved ? (
            <Button type="button" onClick={onOpenSixthFinal}>
              进入真正终局
            </Button>
          ) : threadOverview?.finalUnlocked && threadOverview.ending ? (
            <Button type="button" onClick={onOpenFinal}>
              进入终局档案
            </Button>
          ) : null}
          <Button type="button" onClick={onReplay}>
            <Play aria-hidden="true" />
            在场景中还原
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default TruthDialog;
