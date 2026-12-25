import React from 'react';
import { Lock, Unlock } from 'lucide-react';
import { Button } from '@client/src/components/ui/button';
import { Skeleton } from '@client/src/components/ui/skeleton';
import type { GameThreadOverview } from '@shared/api.interface';
import CrossEvidenceMeter from './CrossEvidenceMeter';

interface ThreadArchivePanelProps {
  overview: GameThreadOverview | null;
  loading?: boolean;
  failed?: boolean;
  onOpenEnding: () => void;
  onOpenSixthEnding: () => void;
  onRetry?: () => void;
}

const ThreadArchivePanel: React.FC<ThreadArchivePanelProps> = ({
  overview,
  loading = false,
  failed = false,
  onOpenEnding,
  onOpenSixthEnding,
  onRetry,
}) => {
  return (
    <section className="landing-thread" aria-label="暗线档案">
      <div className="section-head">
        <div>
          <span className="sc-kicker">HIDDEN THREAD</span>
          <h2>暗线档案</h2>
        </div>
        <span className="section-count">
          {overview
            ? `暗线 ${overview.traceCount}/${overview.totalCases} · 记忆残片 ${overview.memoryCount}/${overview.totalCases}`
            : '暗线 0/5 · 记忆残片 0/5'}
        </span>
      </div>

      {overview && !loading ? (
        <CrossEvidenceMeter
          crossFound={overview.crossFound}
          crossTotal={overview.crossTotal}
          exposeReady={overview.exposeReady}
        />
      ) : null}

      {loading ? (
        <div className="sc-thread-loading" aria-label="暗线档案加载中">
          {[1, 2, 3].map((item) => (
            <div key={item} className="sc-thread-skeleton">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-3/4" />
            </div>
          ))}
        </div>
      ) : failed || !overview ? (
        <div className="sc-thread-failed" role="alert">
          <p>暗线档案暂时无法读取。</p>
          {onRetry ? (
            <Button type="button" variant="outline" size="sm" onClick={onRetry}>
              重新读取
            </Button>
          ) : null}
        </div>
      ) : (
        <>
          <div className="sc-thread-list">
            {overview.fragments.map((fragment) => {
              const number = String(fragment.caseIndex).padStart(2, '0');
              const stateClass = fragment.memoryUnlocked
                ? 'is-complete'
                : fragment.traceUnlocked
                  ? 'is-trace'
                  : 'is-locked';
              return (
                <article
                  key={fragment.caseId}
                  className={`sc-thread-card ${stateClass}`}
                >
                  <div className="sc-thread-card-head">
                    <span className="sc-thread-case">卷宗 {number}</span>
                    <strong>{fragment.caseTitle}</strong>
                    <span className="sc-thread-state">
                      {fragment.memoryUnlocked ? (
                        <>
                          <Unlock aria-hidden="true" />
                          残片已回收
                        </>
                      ) : fragment.traceUnlocked ? (
                        <>
                          <Unlock aria-hidden="true" />
                          暗线已触发
                        </>
                      ) : (
                        <>
                          <Lock aria-hidden="true" />
                          未触发
                        </>
                      )}
                    </span>
                  </div>
                  {fragment.traceUnlocked && fragment.trace ? (
                    <div className="sc-thread-trace">
                      <span>{fragment.traceTitle}</span>
                      <p>{fragment.trace}</p>
                    </div>
                  ) : (
                    <p className="sc-thread-locked">
                      这份卷宗里，还没有出现那个不属于现场的人。
                    </p>
                  )}
                  {fragment.memoryUnlocked && fragment.memory ? (
                    <blockquote className="sc-thread-memory">
                      <span>{fragment.memoryTitle}</span>
                      <p>{fragment.memory}</p>
                    </blockquote>
                  ) : (
                    <p className="sc-thread-memory-locked">
                      {fragment.memoryTitle} · 结案后回收
                    </p>
                  )}
                </article>
              );
            })}
          </div>

          <div className="sc-thread-final">
            {overview.finalUnlocked && overview.ending ? (
              <>
                <div>
                  <span className="sc-kicker">FINAL ARCHIVE UNLOCKED</span>
                  <p>五份卷宗都已归档。档案室最里面的那扇门，正在等你。</p>
                </div>
                <Button type="button" onClick={onOpenEnding}>
                  开启终局档案
                </Button>
              </>
            ) : (
              <>
                <div>
                  <span className="sc-kicker">FINAL ARCHIVE LOCKED</span>
                  <p>
                    还有 {overview.totalCases - overview.memoryCount}{' '}
                    枚记忆残片未回收。回收全部残片后，终局档案才会解锁。
                  </p>
                </div>
                <Button type="button" variant="outline" disabled>
                  <Lock aria-hidden="true" />
                  终局档案
                </Button>
              </>
            )}
          </div>

          <div className="sc-thread-sixth">
            {overview.sixthSolved ? (
              <>
                <div>
                  <span className="sc-kicker">SEALED ROOM 0 · CLOSED</span>
                  <p>
                    第六案已归档。屏幕前的人就是你——真正的终局档案已经解锁。
                  </p>
                </div>
                <Button type="button" onClick={onOpenSixthEnding}>
                  开启真正终局
                </Button>
              </>
            ) : overview.sixthUnlocked ? (
              <>
                <div>
                  <span className="sc-kicker">THE SEVENTH DOOR</span>
                  <p>
                    五枚残片已集齐。档案室最里面那间办公室已经解锁——电脑前坐着一个人，走近看清那张脸。
                  </p>
                </div>
                <span className="sc-thread-sixth-hint">在案卷目录进入卷宗 06</span>
              </>
            ) : (
              <>
                <div>
                  <span className="sc-kicker">THE SEVENTH DOOR · LOCKED</span>
                  <p>
                    集齐五枚记忆残片后，档案室最里面那间办公室才会解锁。
                  </p>
                </div>
                <Button type="button" variant="outline" disabled>
                  <Lock aria-hidden="true" />
                  第六案
                </Button>
              </>
            )}
          </div>
        </>
      )}
    </section>
  );
};

export default ThreadArchivePanel;
