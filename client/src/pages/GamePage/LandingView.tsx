import React from 'react';
import { ArrowRight, Lock } from 'lucide-react';
import { Button } from '@client/src/components/ui/button';
import type { GameCaseSummary } from '@shared/api.interface';
import { getGameErrorMessage } from '@client/src/lib/game-error';
import ThreadArchivePanel from './ThreadArchivePanel';
import { useGameCases, useGameThread } from './hooks';
import { LandingSkeleton } from './GameSkeletons';

interface LandingViewProps {
  onEnter: (caseId: string) => void;
  onOpenEnding?: () => void;
  onOpenSixthEnding?: () => void;
}

const noop = (): void => undefined;

const DifficultyDots: React.FC<{ value: number }> = ({ value }) => {
  return (
    <span className="case-difficulty" aria-label={`难度 ${value} / 5`}>
      {[1, 2, 3, 4, 5].map((level) => (
        <i key={level} className={level <= value ? 'is-on' : ''} />
      ))}
    </span>
  );
};

const CaseCard: React.FC<{
  item: GameCaseSummary;
  onEnter: (caseId: string) => void;
}> = ({ item, onEnter }) => {
  const number = String(item.index).padStart(2, '0');
  const isSixth = item.id === 'case-06';
  if (!item.available) {
    return (
      <article
        className={`case-card is-locked ${isSixth ? 'is-sixth' : ''}`}
        aria-disabled="true"
      >
        <div className="case-card-top">
          <span className="sc-kicker">卷宗 {number}</span>
          <span className="case-lock">
            <Lock aria-hidden="true" />
            {isSixth ? '高度机密' : '待归档'}
          </span>
        </div>
        <h3>{item.title}</h3>
        <p className="case-card-sub">
          {isSixth ? '权限不够 · 无法访问' : item.subtitle}
        </p>
        <p className="case-card-summary">
          {isSixth
            ? '该卷宗属密封层 0 高度机密，当前工牌权限不足，不予开放。'
            : item.summary}
        </p>
        <div className="case-card-foot">
          <DifficultyDots value={item.difficulty} />
          <span className="case-card-meta">
            {isSixth ? '集齐五枚记忆残片后解锁' : '后续案卷整理中'}
          </span>
        </div>
      </article>
    );
  }
  return (
    <button
      type="button"
      className={`case-card is-available ${isSixth ? 'is-sixth' : ''}`}
      onClick={() => onEnter(item.id)}
    >
      <span className="case-card-top">
        <span className="sc-kicker">卷宗 {number}</span>
        {item.solved && item.rating ? (
          <span className={`case-rating case-rating-${item.rating.toLowerCase()}`}>
            已结案 · {item.rating}
          </span>
        ) : (
          <span className="case-status">待侦办</span>
        )}
      </span>
      <span className="case-card-title">{item.title}</span>
      <span className="case-card-sub">{item.subtitle}</span>
      <span className="case-card-summary">{item.summary}</span>
      <span className="case-card-foot">
        <DifficultyDots value={item.difficulty} />
        <span className="case-card-meta">
          {item.time} · {item.durationHint}
        </span>
        <span className="case-card-enter">
          {item.solved ? '重新勘查' : '进入现场'}
          <ArrowRight aria-hidden="true" />
        </span>
      </span>
    </button>
  );
};

const LandingView: React.FC<LandingViewProps> = ({
  onEnter,
  onOpenEnding,
  onOpenSixthEnding,
}) => {
  const casesQuery = useGameCases();
  const threadQuery = useGameThread();

  if (casesQuery.isLoading) {
    return <LandingSkeleton />;
  }

  if (casesQuery.isError || !casesQuery.data) {
    return (
      <div className="os-archive">
        <div className="sc-error-card" role="alert">
          <span className="sc-kicker">ARCHIVE OFFLINE</span>
          <h1>档案室暂时无法打开</h1>
          <p>
            {getGameErrorMessage(
              casesQuery.error,
              '无法读取案卷目录，请稍后重试。',
            )}
          </p>
          <Button type="button" onClick={() => void casesQuery.refetch()}>
            重新调取
          </Button>
        </div>
      </div>
    );
  }

  const visibleCases: GameCaseSummary[] = casesQuery.data.filter(
    (item) => item.id !== 'case-06' || item.available,
  );

  return (
    <div className="os-archive">
      <section className="case-list" aria-label="案卷目录">
        <div className="section-head">
          <span className="sc-kicker">CASE ARCHIVE</span>
          <span className="section-count">{visibleCases.length} 卷</span>
        </div>
        <div className="case-list-items">
          {visibleCases.map((item) => (
            <CaseCard key={item.id} item={item} onEnter={onEnter} />
          ))}
        </div>
      </section>

      {threadQuery.data?.finalUnlocked === true ? (
        <div className="landing-thread-wrap">
          <ThreadArchivePanel
            overview={threadQuery.data ?? null}
            loading={threadQuery.isLoading}
            failed={threadQuery.isError}
            onOpenEnding={onOpenEnding ?? noop}
            onOpenSixthEnding={onOpenSixthEnding ?? noop}
            onRetry={() => void threadQuery.refetch()}
          />
        </div>
      ) : null}
    </div>
  );
};

export default LandingView;
