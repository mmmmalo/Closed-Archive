import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Request } from 'express';
import { randomBytes } from 'crypto';
import { eq } from 'drizzle-orm';
import {
  DRIZZLE_DATABASE,
  type PostgresJsDatabase,
} from '@lark-apaas/fullstack-nestjs-core';
import { caseSession } from '@server/database/schema';
import {
  isGameEndingChoice,
  type DeductionNodePublic,
  type DeductionVerdict,
  type GameCaseState,
  GameCaseSummary,
  GameClue,
  type GameDeduceResponse,
  type GameEndingChoice,
  type GameFinalEnding,
  type GameInspectResponse,
  type GameInteraction,
  type GameProgressInfo,
  type GameRating,
  type GameRetrievalResult,
  type GameThreadOverview,
  type GameAchievementsOverview,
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
} from './game-cases';
import type { CaseProgress } from './case-types';
import {
  FINAL_ENDING,
  SIXTH_ENDING_ESCAPE,
  SIXTH_ENDING_LOOP,
} from './story';
import { computeAchievements } from './achievements';
import { queryRetrieval } from './retrieval';

type Db = PostgresJsDatabase;

export interface WithCookie<T> {
  data: T;
  cookie?: string;
}

interface DeductionRecord {
  slots?: Record<string, string>;
  order?: string[];
  evidence?: string[];
  note?: string;
  locked?: boolean;
  lastVerdict?: DeductionVerdict;
  lastFeedback?: string;
}

interface CaseProgressRecord extends CaseProgress {
  deductions: Record<string, DeductionRecord>;
  startedAt: string;
}

const SIXTH_ENDINGS: Record<GameEndingChoice, GameFinalEnding> = {
  loop: SIXTH_ENDING_LOOP,
  escape: SIXTH_ENDING_ESCAPE,
};

type ProgressMap = Record<string, CaseProgressRecord>;

interface GameSession {
  id: string;
  progress: ProgressMap;
  isNew: boolean;
}

const SESSION_COOKIE = 'sealed_case_session';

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
  const endingChoice =
    typeof value.endingChoice === 'string' && isGameEndingChoice(value.endingChoice)
      ? value.endingChoice
      : undefined;
  return {
    foundClues: toStringArray(value.foundClues),
    misjudgments:
      typeof value.misjudgments === 'number' && value.misjudgments > 0
        ? Math.floor(value.misjudgments)
        : 0,
    hints,
    solved: value.solved === true,
    rating: rating === 'S' || rating === 'A' || rating === 'B' ? rating : null,
    deductions,
    endingChoice,
    startedAt:
      typeof value.startedAt === 'string' ? value.startedAt : new Date().toISOString(),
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

function parseCookies(header: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  for (const part of (header ?? '').split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) out[part.slice(0, idx).trim()] = part.slice(idx + 1).trim();
  }
  return out;
}

function sumHints(hints: Record<string, number>): number {
  return Object.values(hints).reduce((sum, n) => sum + n, 0);
}

function computeRating(prog: CaseProgressRecord): GameRating {
  const hintsUsed = sumHints(prog.hints);
  if (prog.misjudgments === 0 && hintsUsed === 0) return 'S';
  if (prog.misjudgments <= 2 && hintsUsed <= 2) return 'A';
  return 'B';
}

@Injectable()
export class GameService {
  constructor(
    @Inject(DRIZZLE_DATABASE) private readonly db: PostgresJsDatabase,
  ) {}

  async listCases(req: Request): Promise<WithCookie<GameCaseSummary[]>> {
    return this.db.transaction(async (tx) => {
      const sess = await this.resolveSession(tx, req);
      const threadComplete = THREAD_CASE_IDS.every(
        (id) => sess.progress[id]?.solved === true,
      );
      const data = CASE_SUMMARIES.map((summary) => {
        const prog = sess.progress[summary.id];
        return {
          ...summary,
          available:
            summary.id === SIXTH_CASE_ID ? threadComplete : true,
          solved: prog?.solved === true,
          rating: prog?.rating ?? null,
          foundClues: prog?.foundClues?.length ?? 0,
        };
      });
      return this.result(req, sess, data);
    });
  }

  async getThread(req: Request): Promise<WithCookie<GameThreadOverview>> {
    return this.db.transaction(async (tx) => {
      const sess = await this.resolveSession(tx, req);
      return this.result(req, sess, this.buildThreadOverview(sess.progress));
    });
  }

  private buildThreadOverview(progress: ProgressMap): GameThreadOverview {
    const threadDefs = CASE_DEFS.filter((def) =>
      (THREAD_CASE_IDS as readonly string[]).includes(def.id),
    );
    const fragments = threadDefs.map((def) => {
      const prog = progress[def.id];
      const found = new Set(prog?.foundClues ?? []);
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
    const crossClues = CASE_DEFS.flatMap((def) =>
      def.clues
        .filter((clue) => Boolean(clue.crossCaseId))
        .map((clue) => ({ caseId: def.id, clueId: clue.id })),
    );
    const crossTotal = crossClues.length;
    const crossFound = crossClues.filter((item) =>
      (progress[item.caseId]?.foundClues ?? []).includes(item.clueId),
    ).length;
    const exposeReady = finalUnlocked && crossFound === crossTotal;
    const endingChoice: GameEndingChoice | null =
      progress[SIXTH_CASE_ID]?.endingChoice ?? null;
    const sixthEnding: GameFinalEnding | null =
      sixthSolved && endingChoice ? SIXTH_ENDINGS[endingChoice] : null;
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

  async getAchievements(
    req: Request,
  ): Promise<WithCookie<GameAchievementsOverview>> {
    return this.db.transaction(async (tx) => {
      const sess = await this.resolveSession(tx, req);
      const achievements = computeAchievements(sess.progress);
      const unlockedCount = achievements.filter((item) => item.unlocked).length;
      return this.result(req, sess, {
        achievements,
        unlockedCount,
        totalCount: achievements.length,
      });
    });
  }

  async retrieval(
    req: Request,
    query: string,
  ): Promise<WithCookie<GameRetrievalResult>> {
    return this.db.transaction(async (tx) => {
      const sess = await this.resolveSession(tx, req);
      for (const id of THREAD_CASE_IDS) {
        if (!sess.progress[id]) sess.progress[id] = emptyCaseProgress();
      }
      const outcome = queryRetrieval(sess.progress, query);
      if (outcome.unlockedTraceCaseIds.length > 0) {
        await this.saveProgress(tx, sess);
      }
      return this.result(req, sess, {
        query: query.trim(),
        records: outcome.records,
        warnings: outcome.warnings,
        unlockedTraceCaseIds: outcome.unlockedTraceCaseIds,
        clearance: outcome.clearance,
        thread: this.buildThreadOverview(sess.progress),
      });
    });
  }

  private assertCaseUnlocked(caseId: string, progress: ProgressMap): void {
    if (caseId !== SIXTH_CASE_ID) return;
    const unlocked = THREAD_CASE_IDS.every(
      (id) => progress[id]?.solved === true,
    );
    if (!unlocked) {
      throw new ForbiddenException('第六案尚未解锁：请先归档五宗案件');
    }
  }

  async getCase(
    req: Request,
    caseId: string,
  ): Promise<WithCookie<GameCaseState>> {
    return this.db.transaction(async (tx) => {
      const sess = await this.resolveSession(tx, req);
      const def = this.requireCase(caseId);
      this.assertCaseUnlocked(caseId, sess.progress);
      const prog = sess.progress[caseId] ?? emptyCaseProgress();
      return this.result(req, sess, this.buildState(def, prog));
    });
  }

  async inspect(
    req: Request,
    caseId: string,
    body: Record<string, unknown>,
  ): Promise<WithCookie<GameInspectResponse>> {
    if (!isRecord(body)) throw new BadRequestException('请求格式不正确');
    return this.db.transaction(async (tx) => {
      const sess = await this.resolveSession(tx, req);
      const def = this.requireCase(caseId);
      this.assertCaseUnlocked(caseId, sess.progress);
      const clue = def.clues.find((c) => c.id === body.interactionId);
      if (!clue) throw new NotFoundException('勘验点不存在');
      const prog = sess.progress[caseId] ?? emptyCaseProgress();
      sess.progress[caseId] = prog;

      if (
        clue.requiresCase &&
        (sess.progress[clue.requiresCase]?.foundClues?.length ?? 0) === 0
      ) {
        throw new BadRequestException('需先勘验关联案件后再回收此关联线索');
      }

      const missing = clue.requires.filter((id) => !prog.foundClues.includes(id));
      if (missing.length > 0) {
        throw new BadRequestException('需要先完成其他勘验');
      }
      const explodeRaw = body.explode;
      const explode =
        typeof explodeRaw === 'number' && Number.isFinite(explodeRaw)
          ? Math.max(0, Math.min(1, explodeRaw))
          : 0;
      if (explode + 0.005 < clue.minExplode) {
        throw new BadRequestException(
          `需要拆解到 ${Math.round(clue.minExplode * 100)}% 才能勘验`,
        );
      }

      const alreadyFound = prog.foundClues.includes(clue.id);
      if (!alreadyFound) {
        prog.foundClues.push(clue.id);
        await this.saveProgress(tx, sess);
      }
      const gameClue = this.toClue(def, clue);
      return this.result(req, sess, {
        state: this.buildState(def, prog),
        clue: gameClue,
        alreadyFound,
      });
    });
  }

  async deduce(
    req: Request,
    caseId: string,
    body: Record<string, unknown>,
  ): Promise<WithCookie<GameDeduceResponse>> {
    if (!isRecord(body)) throw new BadRequestException('请求格式不正确');
    return this.db.transaction(async (tx) => {
      const sess = await this.resolveSession(tx, req);
      const def = this.requireCase(caseId);
      this.assertCaseUnlocked(caseId, sess.progress);
      const node = def.nodes.find((n) => n.id === body.nodeId);
      if (!node) throw new NotFoundException('推理节点不存在');
      const prog = sess.progress[caseId] ?? emptyCaseProgress();
      sess.progress[caseId] = prog;
      const existing = prog.deductions[node.id];
      if (existing?.locked === true) {
        throw new BadRequestException('该推理已成立，无需再次校验');
      }

      let slots: Record<string, string> | undefined;
      let order: string[] | undefined;
      if (node.kind === 'choice') {
        if (!isRecord(body.slots)) {
          throw new BadRequestException('请填完所有推理结论');
        }
        const picked: Record<string, string> = {};
        for (const slot of node.slots) {
          const value = body.slots[slot.id];
          if (typeof value !== 'string' || !slot.options.includes(value)) {
            throw new BadRequestException('请填完所有推理结论');
          }
          picked[slot.id] = value;
        }
        slots = picked;
      } else {
        const ids = node.orderItems.map((item) => item.id);
        const submitted = Array.isArray(body.order)
          ? body.order.filter((item): item is string => typeof item === 'string')
          : [];
        const unique = new Set(submitted);
        if (
          submitted.length !== ids.length ||
          unique.size !== ids.length ||
          ids.some((id) => !unique.has(id))
        ) {
          throw new BadRequestException('请排列完整时间线');
        }
        order = submitted;
      }

      if (body.evidence !== undefined && !Array.isArray(body.evidence)) {
        throw new BadRequestException('证据格式不正确');
      }
      const evidence = Array.from(
        new Set(toStringArray(body.evidence ?? [])),
      );
      if (evidence.some((id) => !prog.foundClues.includes(id))) {
        throw new BadRequestException('只能引用已记录的线索');
      }
      if (evidence.length > node.maxEvidence) {
        throw new BadRequestException(
          `证据槽最多选择 ${node.maxEvidence} 项`,
        );
      }
      if (body.note !== undefined && typeof body.note !== 'string') {
        throw new BadRequestException('推理笔记格式不正确');
      }
      const note = typeof body.note === 'string' ? body.note.trim().slice(0, 500) : '';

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
          node.answerOrder.every((id, index) => order?.[index] === id);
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
          (group) => !group.some((id) => evidence.includes(id)),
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
          (n) => prog.deductions[n.id]?.locked === true,
        );
        if (allLocked && !prog.solved) {
          prog.solved = true;
          prog.rating = computeRating(prog);
        }
      }
      await this.saveProgress(tx, sess);
      return this.result(req, sess, {
        state: this.buildState(def, prog),
        solvedNow: !wasSolved && prog.solved,
      });
    });
  }

  async hint(
    req: Request,
    caseId: string,
    body: Record<string, unknown>,
  ): Promise<WithCookie<GameCaseState>> {
    if (!isRecord(body)) throw new BadRequestException('请求格式不正确');
    return this.db.transaction(async (tx) => {
      const sess = await this.resolveSession(tx, req);
      const def = this.requireCase(caseId);
      this.assertCaseUnlocked(caseId, sess.progress);
      const node = def.nodes.find((n) => n.id === body['nodeId']);
      if (!node) throw new NotFoundException('推理节点不存在');
      const prog = sess.progress[caseId] ?? emptyCaseProgress();
      sess.progress[caseId] = prog;
      const record = prog.deductions[node.id];
      const count = prog.hints[node.id] ?? 0;
      if (record?.locked !== true && count < node.hints.length) {
        prog.hints[node.id] = count + 1;
        await this.saveProgress(tx, sess);
      }
      return this.result(req, sess, this.buildState(def, prog));
    });
  }

  async chooseEnding(
    req: Request,
    choice: GameEndingChoice,
  ): Promise<WithCookie<GameThreadOverview>> {
    return this.db.transaction(async (tx) => {
      const sess = await this.resolveSession(tx, req);
      const sixthSolved = sess.progress[SIXTH_CASE_ID]?.solved === true;
      if (!sixthSolved) {
        throw new ForbiddenException('第六案尚未通关，无法抉择结局');
      }
      const prog = sess.progress[SIXTH_CASE_ID] ?? emptyCaseProgress();
      sess.progress[SIXTH_CASE_ID] = prog;
      prog.endingChoice = choice;
      await this.saveProgress(tx, sess);
      return this.result(req, sess, this.buildThreadOverview(sess.progress));
    });
  }

  async reset(
    req: Request,
    caseId: string,
  ): Promise<WithCookie<GameCaseState>> {
    return this.db.transaction(async (tx) => {
      const sess = await this.resolveSession(tx, req);
      const def = this.requireCase(caseId);
      this.assertCaseUnlocked(caseId, sess.progress);
      const prog = emptyCaseProgress();
      sess.progress[caseId] = prog;
      await this.saveProgress(tx, sess);
      return this.result(req, sess, this.buildState(def, prog));
    });
  }

  private requireCase(caseId: string): CaseDef {
    const def = getCaseDef(caseId);
    if (!def) throw new NotFoundException('案件尚未归档');
    return def;
  }

  private async resolveSession(db: Db, req: Request): Promise<GameSession> {
    const cookies = parseCookies(req.headers.cookie);
    const headerId = this.readClientSessionId(req.headers['x-case-session']);
    const sid = headerId ?? cookies[SESSION_COOKIE];
    if (sid) {
      const rows = await db
        .select()
        .from(caseSession)
        .where(eq(caseSession.id, sid))
        .for('update');
      if (rows.length > 0) {
        return {
          id: rows[0].id,
          progress: parseProgress(rows[0].progress),
          isNew: false,
        };
      }
      const progress: ProgressMap = {};
      const inserted = await db
        .insert(caseSession)
        .values({ id: sid, progress })
        .onConflictDoNothing({ target: caseSession.id })
        .returning();
      if (inserted.length === 0) {
        const existing = await db
          .select()
          .from(caseSession)
          .where(eq(caseSession.id, sid))
          .for('update');
        if (existing.length > 0) {
          return {
            id: existing[0].id,
            progress: parseProgress(existing[0].progress),
            isNew: false,
          };
        }
      }
      return { id: sid, progress, isNew: true };
    }
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const id = randomBytes(24).toString('base64url');
      const progress: ProgressMap = {};
      const inserted = await db
        .insert(caseSession)
        .values({ id, progress })
        .onConflictDoNothing({ target: caseSession.id })
        .returning();
      if (inserted.length > 0) return { id, progress, isNew: true };
    }
    throw new ConflictException('会话创建冲突，请重试');
  }

  private readClientSessionId(value: unknown): string | null {
    const raw = Array.isArray(value) ? value[0] : value;
    if (typeof raw !== 'string') return null;
    const id = raw.trim();
    return /^[A-Za-z0-9_-]{16,64}$/.test(id) ? id : null;
  }

  private async saveProgress(db: Db, sess: GameSession): Promise<void> {
    await db
      .update(caseSession)
      .set({ progress: sess.progress, updatedAt: new Date() })
      .where(eq(caseSession.id, sess.id));
  }

  private result<T>(req: Request, sess: GameSession, data: T): WithCookie<T> {
    const hasCookie = parseCookies(req.headers.cookie)[SESSION_COOKIE] === sess.id;
    return {
      data,
      cookie: hasCookie
        ? undefined
        : `${SESSION_COOKIE}=${sess.id}; Path=/; HttpOnly; SameSite=Lax`,
    };
  }

  private toClue(def: CaseDef, clue: CaseClueDef): GameClue {
    return {
      id: clue.id,
      partId: clue.partId,
      title: clue.title,
      content: clue.content,
      category: clue.category,
      source: getPartName(def, clue.partId),
      ...(clue.crossCaseId ? { crossCaseId: clue.crossCaseId } : {}),
      ...(clue.requiresCase ? { requiresCase: clue.requiresCase } : {}),
    };
  }

  private toPublicNode(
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

  private buildState(
    def: CaseDef,
    prog: CaseProgressRecord,
  ): GameCaseState {
    const found = new Set(prog.foundClues);
    const clues = def.clues
      .filter((clue) => found.has(clue.id))
      .map((clue) => this.toClue(def, clue));
    const interactions: GameInteraction[] = def.clues.map((clue) => ({
      id: clue.id,
      partId: clue.partId,
      label: clue.actionLabel,
      kind: clue.kind,
      category: clue.category,
      minExplode: clue.minExplode,
      requires: clue.requires,
      found: found.has(clue.id),
      ...(clue.crossCaseId ? { crossCaseId: clue.crossCaseId } : {}),
      ...(clue.requiresCase ? { requiresCase: clue.requiresCase } : {}),
    }));
    const nodes = def.nodes.map((node) => this.toPublicNode(node, prog));
    const lockedNodes = nodes.filter((node) => node.locked).length;
    const progress: GameProgressInfo = {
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
      progress,
      truth: prog.solved ? def.truth : null,
    };
  }
}
