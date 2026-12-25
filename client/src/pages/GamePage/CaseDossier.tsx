import React from 'react';
import { Clock, FileText, MapPin, RotateCcw, User } from 'lucide-react';
import { Button } from '@client/src/components/ui/button';
import type {
  GameCaseInfo,
  GameThreadFragmentPublic,
  GameThreadOverview,
} from '@shared/api.interface';
import CrossEvidenceMeter from './CrossEvidenceMeter';

interface CaseDossierProps {
  meta: GameCaseInfo;
  thread: GameThreadFragmentPublic | null;
  threadOverview?: GameThreadOverview | null;
  onResetRequest: () => void;
}

const CaseDossier: React.FC<CaseDossierProps> = ({
  meta,
  thread,
  threadOverview,
  onResetRequest,
}) => {
  return (
    <div className="sc-panel sc-dossier">
      <div className="sc-panel-heading">
        <span className="sc-kicker">CASE FILE NO.{String(meta.index).padStart(2, '0')}</span>
        <h2>案卷</h2>
        <p className="sc-panel-desc">{meta.subtitle}</p>
      </div>

      <section className="sc-directive" aria-label="派单指令">
        <div className="sc-directive-head">
          <span className="sc-kicker">派单指令</span>
          <span className="sc-directive-to">致 0-7</span>
        </div>
        <p>{meta.directive}</p>
      </section>

      <dl className="sc-dossier-facts">
        <div>
          <dt>
            <MapPin aria-hidden="true" />
            地点
          </dt>
          <dd>{meta.location}</dd>
        </div>
        <div>
          <dt>
            <Clock aria-hidden="true" />
            时间
          </dt>
          <dd>{meta.time}</dd>
        </div>
        <div>
          <dt>
            <FileText aria-hidden="true" />
            难度
          </dt>
          <dd>{'●'.repeat(meta.difficulty)}{'○'.repeat(Math.max(0, 5 - meta.difficulty))} · {meta.durationHint}</dd>
        </div>
      </dl>

      <section className="sc-dossier-section">
        <h3>案情摘要</h3>
        <p>{meta.brief}</p>
        <p className="sc-dossier-objective">侦办目标：{meta.objective}</p>
      </section>

      <section className="sc-dossier-section sc-dossier-cross">
        <h3>跨案证据</h3>
        {threadOverview ? (
          <CrossEvidenceMeter
            crossFound={threadOverview.crossFound}
            crossTotal={threadOverview.crossTotal}
            exposeReady={threadOverview.exposeReady}
          />
        ) : (
          <p>跨案证据梳理中。收拢各卷宗之间相互纠缠的线索，凑齐后即可揭穿 FEI 并逃出。</p>
        )}
      </section>

      <section className="sc-dossier-section">
        <h3>现场初检</h3>
        <blockquote>{meta.initialReport}</blockquote>
      </section>

      <section className="sc-dossier-section sc-handler-note">
        <h3>档案室批注</h3>
        <p>{meta.handlerNote}</p>
      </section>

      <section className="sc-dossier-section">
        <h3>死者</h3>
        <div className="sc-victim">
          <span className="sc-victim-mark" aria-hidden="true">
            <User />
          </span>
          <div>
            <strong>
              {meta.victim.name}
              <span>，{meta.victim.age} 岁</span>
            </strong>
            <span className="sc-victim-identity">{meta.victim.identity}</span>
            <p>{meta.victim.note}</p>
          </div>
        </div>
      </section>

      <section className="sc-dossier-section">
        <h3>相关人物</h3>
        <div className="sc-suspect-list">
          {meta.suspects.map((suspect) => (
            <article key={suspect.name} className="sc-suspect">
              <div className="sc-suspect-head">
                <strong>{suspect.name}</strong>
                <span>{suspect.relation}</span>
              </div>
              <p>{suspect.statement}</p>
            </article>
          ))}
        </div>
      </section>

      {(thread?.traceUnlocked && thread.trace) ||
      (thread?.memoryUnlocked && thread.memory) ? (
        <section className="sc-dossier-section sc-dossier-thread">
          <h3>暗线记录</h3>
          {thread?.traceUnlocked && thread.trace ? (
            <div className="sc-dossier-trace">
              <strong>{thread.traceTitle}</strong>
              <p>{thread.trace}</p>
            </div>
          ) : null}
          {thread?.memoryUnlocked && thread.memory ? (
            <blockquote className="sc-dossier-memory">
              <strong>{thread.memoryTitle}</strong>
              <p>{thread.memory}</p>
            </blockquote>
          ) : null}
        </section>
      ) : null}

      <section className="sc-dossier-section sc-dossier-rules">
        <h3>规则</h3>
        <p>所有线索都能在现场找到；推理必须同时满足结论正确与证据成立。误判与提示只影响 S/A/B 评级。</p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="sc-reset-trigger"
          onClick={onResetRequest}
        >
          <RotateCcw aria-hidden="true" />
          重新侦办本案
        </Button>
      </section>
    </div>
  );
};

export default CaseDossier;
