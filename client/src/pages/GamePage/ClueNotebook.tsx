import React, { useMemo, useState } from 'react';
import { BookOpen, Search } from 'lucide-react';
import { Button } from '@client/src/components/ui/button';
import { Input } from '@client/src/components/ui/input';
import {
  CLUE_CATEGORIES,
  type ClueCategoryFilter,
  type GameCaseSummary,
  type GameClue,
} from '@shared/api.interface';
import { getCrossCaseLabel } from './cross-case';

interface ClueNotebookProps {
  clues: GameClue[];
  totalClues: number;
  caseSummaries?: GameCaseSummary[];
  onOpenClue: (clue: GameClue) => void;
}

const FILTERS: ClueCategoryFilter[] = ['全部', ...CLUE_CATEGORIES];

const ClueNotebook: React.FC<ClueNotebookProps> = ({
  clues,
  totalClues,
  caseSummaries,
  onOpenClue,
}) => {
  const [filter, setFilter] = useState<ClueCategoryFilter>('全部');
  const [search, setSearch] = useState('');

  const visible = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return clues.filter((clue) => {
      if (filter !== '全部' && clue.category !== filter) return false;
      if (!keyword) return true;
      return (
        clue.title.toLowerCase().includes(keyword) ||
        clue.content.toLowerCase().includes(keyword) ||
        clue.source.toLowerCase().includes(keyword)
      );
    });
  }, [clues, filter, search]);

  const countByCategory = useMemo(() => {
    const counts: Record<string, number> = { 全部: clues.length };
    for (const clue of clues) {
      counts[clue.category] = (counts[clue.category] ?? 0) + 1;
    }
    return counts;
  }, [clues]);

  return (
    <div className="sc-panel">
      <div className="sc-panel-heading">
        <span className="sc-kicker">CASE NOTES</span>
        <h2>线索本</h2>
        <p className="sc-panel-desc">
          已记录 {clues.length} / {totalClues} 条。未发现的线索不会出现在这里。
        </p>
      </div>

      <div className="sc-clue-search">
        <Search aria-hidden="true" />
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="搜索线索标题、正文或来源…"
          aria-label="搜索线索"
          className="sc-clue-search-input"
        />
      </div>

      <div className="sc-filter-row" role="group" aria-label="按类别筛选线索">
        {FILTERS.map((item) => {
          const count = countByCategory[item] ?? 0;
          if (item !== '全部' && count === 0) return null;
          return (
            <button
              key={item}
              type="button"
              className={`sc-filter-chip ${filter === item ? 'is-active' : ''}`}
              aria-pressed={filter === item}
              onClick={() => setFilter(item)}
            >
              {item}
              <span>{count}</span>
            </button>
          );
        })}
      </div>

      {visible.length === 0 ? (
        <div className="sc-empty">
          <BookOpen aria-hidden="true" />
          {clues.length === 0 ? (
            <>
              <p>还没有记录任何线索。</p>
              <span>回到现场，点击三维部件或现场环境开始勘验。</span>
            </>
          ) : (
            <>
              <p>没有匹配的线索。</p>
              <span>试试其他关键词，或切换类别筛选。</span>
            </>
          )}
        </div>
      ) : (
        <div className="sc-clue-list">
          {visible.map((clue) => (
            <Button
              key={clue.id}
              type="button"
              variant="ghost"
              className="sc-clue-card"
              onClick={() => onOpenClue(clue)}
            >
              <span className="sc-clue-card-top">
                <span className="sc-clue-cat">{clue.category}</span>
                <span className="sc-clue-source">{clue.source}</span>
              </span>
              <span className="sc-clue-title">{clue.title}</span>
              {clue.crossCaseId ? (
                <span className="sc-clue-cross">
                  {getCrossCaseLabel(clue.crossCaseId, caseSummaries)}
                </span>
              ) : null}
              <span className="sc-clue-excerpt">{clue.content}</span>
              <span className="sc-clue-more">查看完整记录</span>
            </Button>
          ))}
        </div>
      )}
    </div>
  );
};

export default ClueNotebook;
