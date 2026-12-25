import React, { useEffect, useState } from 'react';
import { Cpu, Lock, Radio, Search, Sparkles } from 'lucide-react';
import { Slider } from '@client/src/components/ui/slider';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@client/src/components/ui/dialog';
import { Button } from '@client/src/components/ui/button';
import { Input } from '@client/src/components/ui/input';
import { Skeleton } from '@client/src/components/ui/skeleton';
import type {
  GameRetrievalClearance,
  GameRetrievalRecord,
  GameRetrievalResult,
  GameRetrievalWarning,
} from '@shared/api.interface';
import { getGameErrorMessage } from '@client/src/lib/game-error';
import { useGameCases, useRetrieval } from './hooks';
import TypewriterText from './TypewriterText';
import './archive.css';

interface RetrievalPanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onForbidden?: () => void;
}

const CLEARANCE_LABELS: Record<GameRetrievalClearance, string> = {
  0: '公开',
  1: '受限',
  2: '绝密',
};

const SKELETON_SLOTS: number[] = [0, 1, 2];
const TARGET_FREQ = 62;
const LINK_STORAGE_KEY = 'sealed_link';

const RETRIEVAL_HINTS: { text: string; caseId?: string }[] = [
  { text: '监控 雪花', caseId: 'case-01' },
  { text: 'B2 立柱', caseId: 'case-01' },
  { text: '程远', caseId: 'case-01' },
  { text: '1 号电梯', caseId: 'case-02' },
  { text: '07 号吊厢', caseId: 'case-05' },
  { text: '邝明' },
];

const RetrievalPanel: React.FC<RetrievalPanelProps> = ({
  open,
  onOpenChange,
  onForbidden,
}) => {
  const [query, setQuery] = useState<string>('');
  const [freq, setFreq] = useState<number>(20);
  const [linked, setLinked] = useState<boolean>(
    () => sessionStorage.getItem(LINK_STORAGE_KEY) === '1',
  );
  const retrieval = useRetrieval();
  const cases = useGameCases();
  const investigated: boolean = (cases.data ?? []).some(
    (c) => c.foundClues > 0,
  );
  const foundByCase = new Map<string, number>(
    (cases.data ?? []).map((c) => [c.id, c.foundClues]),
  );
  const visibleHints = RETRIEVAL_HINTS.filter((hint) =>
    hint.caseId ? (foundByCase.get(hint.caseId) ?? 0) > 0 : investigated,
  );
  useEffect(() => {
    if (!linked && Math.abs(freq - TARGET_FREQ) <= 3) {
      setLinked(true);
      sessionStorage.setItem(LINK_STORAGE_KEY, '1');
    }
  }, [freq, linked]);
  const signal: number = Math.max(0, 100 - Math.abs(freq - TARGET_FREQ) * 4);
  const trimmedQuery: string = query.trim();
  const result: GameRetrievalResult | undefined = retrieval.data;
  const warnings: GameRetrievalWarning[] = result ? result.warnings : [];
  const records: GameRetrievalRecord[] = result ? result.records : [];
  const answerSummary: string = result
    ? records.length > 0
      ? `已综合 ${records.length} 条授权档案，给出以下检索结论与引用。`
      : '授权范围内未命中相关记录。'
    : '';
  const confidence: number = Math.min(98, 62 + records.length * 7);

  useEffect(() => {
    if (warnings.length > 0) onForbidden?.();
  }, [warnings.length, onForbidden]);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (trimmedQuery.length === 0 || retrieval.isPending) return;
    retrieval.mutate({ query: trimmedQuery });
  };

  const handleOpenChange = (next: boolean): void => {
    if (!next) {
      retrieval.reset();
      setQuery('');
    }
    onOpenChange(next);
  };

  const handleQueryChange = (
    event: React.ChangeEvent<HTMLInputElement>,
  ): void => {
    setQuery(event.target.value);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sc-portal sc-dialog sc-ret-dialog">
        <DialogHeader>
          <span className="sc-kicker">ORACLE // COGNITIVE RETRIEVAL</span>
          <DialogTitle>ORACLE 内部语义核心</DialogTitle>
          <DialogDescription>
            密封层内置认知检索模型 · 仅限授权会话
          </DialogDescription>
        </DialogHeader>

        <div className="ret-ai-bar" aria-label="模型状态">
          <span>
            <Cpu size={12} aria-hidden="true" /> ORACLE-7
          </span>
          <span>上下文 128K</span>
          <span>链路 加密</span>
          <span>权限 分级授权</span>
        </div>

        {linked ? null : (
          <div className="ret-link" role="group" aria-label="建立检索链路">
            <div className="ret-link-head">
              <Radio size={14} aria-hidden="true" />
              <span>建立加密链路 · 握手频率 {TARGET_FREQ}.0 MHz</span>
            </div>
            <Slider
              value={[freq]}
              min={0}
              max={100}
              step={1}
              onValueChange={(value: number[]) => setFreq(value[0] ?? 0)}
              aria-label="调谐频率"
            />
            <div className="ret-link-meta">
              <span>{`当前 ${freq}.0 MHz`}</span>
              <span className="ret-link-signal" aria-label={`信号强度 ${signal}%`}>
                <span style={{ width: `${signal}%` }} />
              </span>
              <span>{`信号 ${signal}%`}</span>
            </div>
            <Button
              type="button"
              variant="outline"
              className="ret-link-auto"
              onClick={() => setFreq(TARGET_FREQ)}
            >
              自动对齐
            </Button>
          </div>
        )}

        {linked ? (
        <form className="ret-search" onSubmit={handleSubmit} role="search">
          <Input
            className="ret-input"
            value={query}
            onChange={handleQueryChange}
            placeholder="向 ORACLE 提问（自然语言）"
            aria-label="向 ORACLE 提问"
            maxLength={100}
            autoComplete="off"
          />
          <Button
            type="submit"
            className="ret-submit"
            disabled={trimmedQuery.length === 0 || retrieval.isPending}
          >
            <Search size={15} aria-hidden="true" />
            {retrieval.isPending ? '解析中…' : '解析'}
          </Button>
        </form>
        ) : null}

        <p className="ret-hints">
          <span className="ret-hints-label">可检索示例</span>
          {visibleHints.length > 0 ? (
            <span className="ret-hints-list">
              {visibleHints.map((hint) => hint.text).join(' · ')}
            </span>
          ) : (
            <span className="ret-hints-list ret-hints-list--locked">
              勘验现场发现线索后开放示例
            </span>
          )}
          <span className="ret-hints-note">受限条目需相应权限</span>
        </p>

        <div className="ret-body">
          {retrieval.isPending ? (
            <>
              <p className="ret-stream" role="status">
                ORACLE 正在解析语义…
              </p>
            <div
              className="ret-skeletons"
              role="status"
              aria-busy="true"
              aria-label="检索中"
            >
              {SKELETON_SLOTS.map((slot: number) => (
                <div className="ret-record ret-record--skeleton" key={`ret-skel-${slot}`}>
                  <div className="ret-record-head">
                    <Skeleton className="ret-skel-title" />
                    <Skeleton className="ret-skel-badge" />
                  </div>
                  <Skeleton className="ret-skel-line" />
                  <Skeleton className="ret-skel-line ret-skel-line--short" />
                </div>
              ))}
            </div>
            </>
          ) : retrieval.isError ? (
            <p className="ret-error" role="alert">
              {getGameErrorMessage(retrieval.error, '检索失败，请稍后重试。')}
            </p>
          ) : (
            <>
              {warnings.length > 0 ? (
                <div className="ret-warnings" role="alert" aria-label="越界提醒">
                  {warnings.map((warning: GameRetrievalWarning) => (
                    <p
                      key={warning.kind}
                      className={`ret-warning ret-warning--${warning.kind}`}
                    >
                      {warning.kind === 'system' ? (
                        <Lock size={14} aria-hidden="true" />
                      ) : null}
                      <span>{warning.text}</span>
                    </p>
                  ))}
                </div>
              ) : null}

              {result && result.unlockedTraceCaseIds.length > 0 ? (
                <p className="ret-unlock" role="status">
                  {`档案联动：已解锁 ${result.unlockedTraceCaseIds.length} 条无档访客记录。`}
                </p>
              ) : null}

              {result ? (
                <div className="ret-ai-answer" role="status">
                  <div className="ret-ai-answer-head">
                    <Sparkles size={14} aria-hidden="true" />
                    <span>ORACLE-7 · 语义综合</span>
                    <span className="ret-ai-conf">{`置信度 ${confidence}%`}</span>
                  </div>
                  <TypewriterText
                    className="ret-ai-answer-text"
                    text={answerSummary}
                  />
                  {records.length > 0 ? (
                    <p className="ret-ai-cite-label">
                      {`引用档案 ${records.length} 条`}
                    </p>
                  ) : null}
                </div>
              ) : null}

              {result ? (
                records.length > 0 ? (
                  <ul className="ret-records">
                    {records.map((record: GameRetrievalRecord) => (
                      <li
                        key={record.id}
                        className={`ret-record ret-record--c${record.clearance}`}
                      >
                        <div className="ret-record-head">
                          <h3 className="ret-record-title">{record.title}</h3>
                          <span className="ret-record-clearance">
                            {CLEARANCE_LABELS[record.clearance]}
                          </span>
                        </div>
                        <p className="ret-record-body">{record.body}</p>
                        <p className="ret-record-keywords">
                          {`关键词：${record.keywords.slice(0, 6).join(' / ')}`}
                        </p>
                      </li>
                    ))}
                  </ul>
                ) : warnings.length === 0 ? (
                  <p className="ret-empty">ORACLE 未在授权范围内找到匹配记录。</p>
                ) : null
              ) : (
                <p className="ret-empty">向 ORACLE 提问，检索授权档案。</p>
              )}
            </>
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOpenChange(false)}
          >
            关闭
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default RetrievalPanel;
