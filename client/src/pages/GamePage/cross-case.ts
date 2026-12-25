import type { GameCaseSummary } from '@shared/api.interface';

/** requiresCase 关联的案件里已找到至少一条线索（foundClues > 0）时，该线索才允许显露 */
export function isCrossCaseReady(
  item: { requiresCase?: string },
  readyCaseIds: ReadonlySet<string>,
): boolean {
  if (!item.requiresCase) return true;
  return readyCaseIds.has(item.requiresCase);
}

export function buildReadyCaseIds(cases?: GameCaseSummary[]): Set<string> {
  const set = new Set<string>();
  for (const item of cases ?? []) {
    if (item.foundClues > 0) set.add(item.id);
  }
  return set;
}

/** 跨案徽标文案：关联 · 案02 十四层的空轿厢 */
export function getCrossCaseLabel(
  caseId: string,
  cases?: GameCaseSummary[],
): string {
  const target = (cases ?? []).find((item) => item.id === caseId);
  if (!target) {
    return `关联 · 案${caseId.replace(/^case-/, '')}`;
  }
  return `关联 · 案${String(target.index).padStart(2, '0')} ${target.title}`;
}
