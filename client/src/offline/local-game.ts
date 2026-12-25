import {
  isGameEndingChoice,
  type DeductionNodePublic,
  type DeductionVerdict,
  type GameAchievementsOverview,
  type GameCaseState,
  type GameCaseSummary,
  type GameClue,
  type GameDeduceRequest,
  type GameDeduceResponse,
  type GameEndingChoice,
  type GameHintRequest,
  type GameInspectRequest,
  type GameInspectResponse,
  type GameInteraction,
  type GameProgressInfo,
  type GameRating,
  type GameRetrievalResult,
  type GameThreadOverview,
} from '@shared/api.interface';
import {
  CASE_DEFS,
  CASE_SUMMARIES,
  SIXTH_CASE_ID,
  THREAD_CASE_IDS,
  getCaseDef,
  getPartName,
  type CaseClueDef,
  type CaseDef,
  type CaseNodeDef,
} from '../../../server/modules/game/game-cases';
import {
  FINAL_ENDING,
  SIXTH_ENDING_ESCAPE,
  SIXTH_ENDING_LOOP,
} from '../../../server/modules/game/story';
import { computeAchievements } from '../../../server/modules/game/achievements';
import { queryRetrieval } from '../../../server/modules/game/retrieval';

const STORAGE_KEY = 'sealed_offline_progress';

interface DeductionRecord {
  slots?: Record<string, string>;
  order?: string[];
  evidence?: string[];
  note?: string;
  locked?: boolean;
  lastVerdict?: DeductionVerdict;
  lastFeedback?: string;
}

interface CaseProgressRecord {
  foundClues: string[];
  misjudgments: number;
  hints: Record<string, number>;
  solved: boolean;
  rating: GameRating | null;
  deductions: Record<string, DeductionRecord>;
  endingChoice?: GameEndingChoice;
  startedAt: string;
}

type ProgressMap = Record<string, CaseProgressRecord>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string');
}

function parseDeduction(value: unknown): DeductionRecord | null {
  if (!isRecord(value)) return null;
  const record: DeductionRecord = {};
  if (isRecord(value.slots)) {
    const slots: Record<string, string> = {};
    for (const [key, val] of Object.entries(value.slots)) {
      if (typeof val === 'string') slots[key] = val;
    }
    record.slots = slots;
  }
  if (Array.isArray(value.order)) record.order = toStringArray(value.order);
  if (Array.isArray(value.evidence)) {
    record.evidence = toStringArray(value.evidence);
  }
  if (typeof value.note === 'string') record.note = value.note;
  if (typeof value.locked === 'boolean') record.locked = value.locked;
  if (
    value.lastVerdict === 'ok' ||
    value.lastVerdict === 'weak' ||
    value.lastVerdict === 'wrong'
  ) {
    record.lastVerdict = value.lastVerdict;
  }
  if (typeof value.lastFeedback === 'string') {
    record.lastFeedback = value.lastFeedback;
  }
  return record;
}

function parseCaseProgress(value: unknown): CaseProgressRecord | null {
  if (!isRecord(value)) return null;
  const hints: Record<string, number> = {};
  if (isRecord(value.hints)) {
    for (const [key, val] of Object.entries(value.hints)) {
      if (typeof val === 'number' && Number.isFinite(val)) {
        hints[key] = Math.max(0, Math.floor(val));
      }
    }
  }
  const deductions: Record<string, DeductionRecord> = {};
  if (isRecord(value.deductions)) {
    for (const [key, val] of Object.entries(value.deductions)) {
      const parsed = parseDeduction(val);
      if (parsed) deductions[key] = parsed;
    }
  }
  const rating = value.rating;
  return {
    foundClues: toStringArray(value.foundClues),
    misjudgments:
      typeof value.misjudgments === 'number' && value.misjudgments > 0
        ? Math.floor(value.misjudgments)
        : 0,
    hints,
    solved: value.solved === true,
    rating: rating === 'S' || rating === 'A' || rating === 'B' ? rating : null,
    endingChoice:
      typeof value.endingChoice === 'string' &&
      isGameEndingChoice(value.endingChoice)
        ? value.endingChoice
        : undefined,
    deductions,
    startedAt:
      typeof value.startedAt === 'string'
        ? value.startedAt
        : new Date().toISOString(),
  };
}

function parseProgress(raw: unknown): ProgressMap {
  if (!isRecord(raw)) return {};
  const out: ProgressMap = {};
  for (const [key, value] of Object.entries(raw)) {
    const parsed = parseCaseProgress(value);
    if (parsed) out[key] = parsed;
  }
  return out;
}

function emptyCaseProgress(): CaseProgressRecord {
  return {
    foundClues: [],
    misjudgments: 0,
    hints: {},
    solved: false,
    rating: null,
    deductions: {},
    startedAt: new Date().toISOString(),
  };
}

function sumHints(hints: Record<string, number>): number {
  return Object.values(hints).reduce((sum: number, n: number) => sum + n, 0);
}

function computeRating(prog: CaseProgressRecord): GameRating {
  const hintsUsed = sumHints(prog.hints);
  if (prog.misjudgments === 0 && hintsUsed === 0) return 'S';
  if (prog.misjudgments <= 2 && hintsUsed <= 2) return 'A';
  return 'B';
}

function loadProgress(): ProgressMap {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return parseProgress(JSON.parse(raw) as unknown);
  } catch {
    return {};
  }
}

function saveProgress(progress: ProgressMap): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // 本地存储不可用时仅本次会话内存态生效
  }
}

function requireCase(caseId: string): CaseDef {
  const def = getCaseDef(caseId);
  if (!def) throw new Error('案件尚未归档');
  return def;
}

function assertCaseUnlocked(caseId: string, progress: ProgressMap): void {
  if (caseId !== SIXTH_CASE_ID) return;
  const unlocked = THREAD_CASE_IDS.every(
    (id: string) => progress[id]?.solved === true,
  );
  if (!unlocked) throw new Error('第六案尚未解锁：请先归档五宗案件');
}

function ensureCaseProgress(
  progress: ProgressMap,
  caseId: string,
): CaseProgressRecord {
  const existing = progress[caseId];
  if (existing) return existing;
  const fresh = emptyCaseProgress();
  progress[caseId] = fresh;
  return fresh;
}

function buildThreadOverview(progress: ProgressMap): GameThreadOverview {
  const threadDefs: CaseDef[] = CASE_DEFS.filter((def: CaseDef) =>
    (THREAD_CASE_IDS as readonly string[]).includes(def.id),
  );
  const fragments = threadDefs.map((def: CaseDef) => {
    const prog = progress[def.id];
    const found = new Set<string>(prog?.foundClues ?? []);
    const traceUnlocked = found.has(def.thread.triggerClueId);
    const memoryUnlocked = prog?.solved === true;
    return {
      caseId: def.id,
      caseIndex: def.index,
      caseTitle: def.meta.title,
      traceTitle: def.thread.traceTitle,
      memoryTitle: def.thread.memoryTitle,
      traceUnlocked,
      memoryUnlocked,
      trace: traceUnlocked ? def.thread.trace : null,
      memory: memoryUnlocked ? def.thread.memory : null,
    };
  });
  const traceCount = fragments.filter((item) => item.traceUnlocked).length;
  const memoryCount = fragments.filter((item) => item.memoryUnlocked).length;
  const finalUnlocked = memoryCount === threadDefs.length;
  const sixthSolved = progress[SIXTH_CASE_ID]?.solved === true;
  const crossRefs = CASE_DEFS.flatMap((d: CaseDef) =>
    d.clues
      .filter((c: CaseClueDef) => c.crossCaseId)
      .map((c: CaseClueDef) => ({ caseId: d.id, clueId: c.id })),
  );
  const crossTotal = crossRefs.length;
  const crossFound = crossRefs.filter((r) =>
    (progress[r.caseId]?.foundClues ?? []).includes(r.clueId),
  ).length;
  const exposeReady = finalUnlocked && crossFound === crossTotal;
  const endingChoice: GameEndingChoice | null =
    progress[SIXTH_CASE_ID]?.endingChoice ?? null;
  const sixthEnding = sixthSolved && endingChoice
    ? endingChoice === 'loop'
      ? SIXTH_ENDING_LOOP
      : SIXTH_ENDING_ESCAPE
    : null;
  return {
    fragments,
    traceCount,
    memoryCount,
    totalCases: threadDefs.length,
    finalUnlocked,
    ending: finalUnlocked ? FINAL_ENDING : null,
    sixthUnlocked: finalUnlocked,
    sixthSolved,
    sixthEnding,
    crossFound,
    crossTotal,
    exposeReady,
    endingChoice,
  };
}

function toClue(def: CaseDef, clue: CaseClueDef): GameClue {
  return {
    id: clue.id,
    partId: clue.partId,
    title: clue.title,
    content: clue.content,
    category: clue.category,
    source: getPartName(def, clue.partId),
    crossCaseId: clue.crossCaseId,
    requiresCase: clue.requiresCase,
  };
}

function toPublicNode(
  node: CaseNodeDef,
  prog: CaseProgressRecord,
): DeductionNodePublic {
  const attempt = prog.deductions[node.id] ?? {};
  const revealedCount = Math.min(
    prog.hints[node.id] ?? 0,
    node.hints.length,
  );
  return {
    id: node.id,
    title: node.title,
    prompt: node.prompt,
    kind: node.kind,
    slots: node.slots.map((slot) => ({
      id: slot.id,
      label: slot.label,
      options: slot.options,
    })),
    orderItems: node.orderItems,
    minEvidence: node.evidenceGroups.length,
    maxEvidence: node.maxEvidence,
    hintsRevealed: node.hints.slice(0, revealedCount),
    hintTotal: node.hints.length,
    locked: attempt.locked === true,
    values: node.kind === 'choice' ? attempt.slots ?? {} : {},
    order:
      attempt.order && attempt.order.length > 0
        ? attempt.order
        : node.orderItems.map((item) => item.id),
    evidence: attempt.evidence ?? [],
    note: attempt.note ?? '',
    lastVerdict: attempt.lastVerdict ?? null,
    lastFeedback: attempt.lastFeedback ?? '',
  };
}

function buildState(def: CaseDef, prog: CaseProgressRecord): GameCaseState {
  const found = new Set<string>(prog.foundClues);
  const clues = def.clues
    .filter((clue: CaseClueDef) => found.has(clue.id))
    .map((clue: CaseClueDef) => toClue(def, clue));
  const interactions: GameInteraction[] = def.clues.map((clue: CaseClueDef) => ({
    id: clue.id,
    partId: clue.partId,
    label: clue.actionLabel,
    kind: clue.kind,
    category: clue.category,
    minExplode: clue.minExplode,
    requires: clue.requires,
    found: found.has(clue.id),
    crossCaseId: clue.crossCaseId,
    requiresCase: clue.requiresCase,
  }));
  const nodes = def.nodes.map((node: CaseNodeDef) => toPublicNode(node, prog));
  const lockedNodes = nodes.filter((node) => node.locked).length;
  const progressInfo: GameProgressInfo = {
    foundClues: clues.length,
    totalClues: def.clues.length,
    lockedNodes,
    totalNodes: def.nodes.length,
    misjudgments: prog.misjudgments,
    hintsUsed: sumHints(prog.hints),
    solved: prog.solved,
    rating: prog.rating,
  };
  return {
    viewer: def.viewer,
    meta: {
      id: def.id,
      index: def.index,
      ...def.meta,
      difficulty: def.difficulty,
      durationHint: def.durationHint,
    },
    parts: def.parts,
    interactions,
    clues,
    nodes,
    progress: progressInfo,
    truth: prog.solved ? def.truth : null,
  };
}

export async function listCases(): Promise<GameCaseSummary[]> {
  const progress = loadProgress();
  const threadComplete = THREAD_CASE_IDS.every(
    (id: string) => progress[id]?.solved === true,
  );
  return CASE_SUMMARIES.map((summary: GameCaseSummary) => {
    const prog = progress[summary.id];
    return {
      ...summary,
      available: summary.id === SIXTH_CASE_ID ? threadComplete : true,
      solved: prog?.solved === true,
      rating: prog?.rating ?? null,
      foundClues: prog?.foundClues?.length ?? 0,
    };
  });
}

export async function getThread(): Promise<GameThreadOverview> {
  return buildThreadOverview(loadProgress());
}

export async function setEndingChoice(
  choice: GameEndingChoice,
): Promise<GameThreadOverview> {
  const progress = loadProgress();
  if (progress[SIXTH_CASE_ID]?.solved !== true) {
    throw new Error('第六案尚未通关，无法抉择结局');
  }
  const prog = ensureCaseProgress(progress, SIXTH_CASE_ID);
  prog.endingChoice = choice;
  saveProgress(progress);
  return buildThreadOverview(progress);
}

export async function getAchievements(): Promise<GameAchievementsOverview> {
  const progress = loadProgress();
  const achievements = computeAchievements(progress);
  const unlockedCount = achievements.filter((item) => item.unlocked).length;
  return {
    achievements,
    unlockedCount,
    totalCount: achievements.length,
  };
}

export async function getCase(caseId: string): Promise<GameCaseState> {
  const progress = loadProgress();
  const def = requireCase(caseId);
  assertCaseUnlocked(caseId, progress);
  const prog = progress[caseId] ?? emptyCaseProgress();
  return buildState(def, prog);
}

export async function inspect(
  caseId: string,
  body: GameInspectRequest,
): Promise<GameInspectResponse> {
  const progress = loadProgress();
  const def = requireCase(caseId);
  assertCaseUnlocked(caseId, progress);
  const clue = def.clues.find((c: CaseClueDef) => c.id === body.interactionId);
  if (!clue) throw new Error('勘验点不存在');
  const prog = ensureCaseProgress(progress, caseId);

  const missing = clue.requires.filter(
    (id: string) => !prog.foundClues.includes(id),
  );
  if (missing.length > 0) {
    throw new Error('需要先完成其他勘验');
  }
  if (
    clue.requiresCase &&
    (progress[clue.requiresCase]?.foundClues.length ?? 0) === 0
  ) {
    throw new Error('需先勘验关联案件后再回收此关联线索');
  }
  const explodeRaw = body.explode;
  const explode =
    typeof explodeRaw === 'number' && Number.isFinite(explodeRaw)
      ? Math.max(0, Math.min(1, explodeRaw))
      : 0;
  if (explode + 0.005 < clue.minExplode) {
    throw new Error(`需要拆解到 ${Math.round(clue.minExplode * 100)}% 才能勘验`);
  }

  const alreadyFound = prog.foundClues.includes(clue.id);
  if (!alreadyFound) {
    prog.foundClues.push(clue.id);
    saveProgress(progress);
  }
  return {
    state: buildState(def, prog),
    clue: toClue(def, clue),
    alreadyFound,
  };
}

export async function deduce(
  caseId: string,
  body: GameDeduceRequest,
): Promise<GameDeduceResponse> {
  const progress = loadProgress();
  const def = requireCase(caseId);
  assertCaseUnlocked(caseId, progress);
  const node = def.nodes.find((n: CaseNodeDef) => n.id === body.nodeId);
  if (!node) throw new Error('推理节点不存在');
  const prog = ensureCaseProgress(progress, caseId);
  const existing = prog.deductions[node.id];
  if (existing?.locked === true) {
    throw new Error('该推理已成立，无需再次校验');
  }

  let slots: Record<string, string> | undefined;
  let order: string[] | undefined;
  if (node.kind === 'choice') {
    const rawSlots = body.slots;
    if (!isRecord(rawSlots)) {
      throw new Error('请填完所有推理结论');
    }
    const picked: Record<string, string> = {};
    for (const slot of node.slots) {
      const value = rawSlots[slot.id];
      if (typeof value !== 'string' || !slot.options.includes(value)) {
        throw new Error('请填完所有推理结论');
      }
      picked[slot.id] = value;
    }
    slots = picked;
  } else {
    const ids: string[] = node.orderItems.map((item) => item.id);
    const rawOrder = body.order;
    const submitted: string[] = Array.isArray(rawOrder)
      ? rawOrder.filter(
          (item: unknown): item is string => typeof item === 'string',
        )
      : [];
    const unique = new Set<string>(submitted);
    if (
      submitted.length !== ids.length ||
      unique.size !== ids.length ||
      ids.some((id: string) => !unique.has(id))
    ) {
      throw new Error('请排列完整时间线');
    }
    order = submitted;
  }

  if (body.evidence !== undefined && !Array.isArray(body.evidence)) {
    throw new Error('证据格式不正确');
  }
  const evidence: string[] = Array.from(
    new Set<string>(toStringArray(body.evidence ?? [])),
  );
  if (evidence.some((id: string) => !prog.foundClues.includes(id))) {
    throw new Error('只能引用已记录的线索');
  }
  if (evidence.length > node.maxEvidence) {
    throw new Error(`证据槽最多选择 ${node.maxEvidence} 项`);
  }
  if (body.note !== undefined && typeof body.note !== 'string') {
    throw new Error('推理笔记格式不正确');
  }
  const note: string =
    typeof body.note === 'string' ? body.note.trim().slice(0, 500) : '';

  let correct = true;
  if (node.kind === 'choice') {
    for (const slot of node.slots) {
      if (!slot.answer.includes(slots?.[slot.id] ?? '')) {
        correct = false;
        break;
      }
    }
  } else {
    correct =
      node.answerOrder.length === (order?.length ?? 0) &&
      node.answerOrder.every(
        (id: string, index: number) => order?.[index] === id,
      );
  }

  let verdict: DeductionVerdict;
  let feedback: string;
  let locked = false;
  if (!correct) {
    verdict = 'wrong';
    feedback = node.wrongFeedback;
    prog.misjudgments += 1;
  } else {
    const missingGroups = node.evidenceGroups.filter(
      (group: string[]) => !group.some((id: string) => evidence.includes(id)),
    );
    if (missingGroups.length > 0) {
      verdict = 'weak';
      feedback = `结论成立，但证据链不完整：还缺少 ${missingGroups.length} 组关键证据。`;
    } else {
      verdict = 'ok';
      feedback = '推理成立，已锁定。';
      locked = true;
    }
  }

  prog.deductions[node.id] = {
    slots,
    order,
    evidence,
    note,
    locked,
    lastVerdict: verdict,
    lastFeedback: feedback,
  };

  const wasSolved = prog.solved;
  if (locked) {
    const allLocked = def.nodes.every(
      (n: CaseNodeDef) => prog.deductions[n.id]?.locked === true,
    );
    if (allLocked && !prog.solved) {
      prog.solved = true;
      prog.rating = computeRating(prog);
    }
  }
  saveProgress(progress);
  return {
    state: buildState(def, prog),
    solvedNow: !wasSolved && prog.solved,
  };
}

export async function hint(
  caseId: string,
  body: GameHintRequest,
): Promise<GameCaseState> {
  const progress = loadProgress();
  const def = requireCase(caseId);
  assertCaseUnlocked(caseId, progress);
  const node = def.nodes.find((n: CaseNodeDef) => n.id === body.nodeId);
  if (!node) throw new Error('推理节点不存在');
  const prog = ensureCaseProgress(progress, caseId);
  const record = prog.deductions[node.id];
  const count = prog.hints[node.id] ?? 0;
  if (record?.locked !== true && count < node.hints.length) {
    prog.hints[node.id] = count + 1;
    saveProgress(progress);
  }
  return buildState(def, prog);
}

export async function reset(caseId: string): Promise<GameCaseState> {
  const progress = loadProgress();
  const def = requireCase(caseId);
  assertCaseUnlocked(caseId, progress);
  const prog = emptyCaseProgress();
  progress[caseId] = prog;
  saveProgress(progress);
  return buildState(def, prog);
}

export async function retrieval(query: string): Promise<GameRetrievalResult> {
  const progress = loadProgress();
  for (const id of THREAD_CASE_IDS) {
    if (!progress[id]) progress[id] = emptyCaseProgress();
  }
  const outcome = queryRetrieval(progress, query);
  if (outcome.unlockedTraceCaseIds.length > 0) {
    saveProgress(progress);
  }
  return {
    query: query.trim(),
    records: outcome.records,
    warnings: outcome.warnings,
    unlockedTraceCaseIds: outcome.unlockedTraceCaseIds,
    clearance: outcome.clearance,
    thread: buildThreadOverview(progress),
  };
}
