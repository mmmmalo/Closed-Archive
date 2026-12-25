import {
  CLUE_CATEGORIES,
  SCENE_SHAPES,
  VICTIM_MODEL_KINDS,
  VICTIM_MODEL_POSES,
  type ClueCategory,
  type GameCaseInfo,
  type GameEndingChoice,
  type GamePart,
  type GameRating,
  type GameTruth,
  type SceneViewerKind,
} from '@shared/api.interface';

/** 单案持久化进度：服务端存于 case_session.progress[caseId] */
export interface CaseProgress {
  foundClues: string[];
  misjudgments: number;
  hints: Record<string, number>;
  solved: boolean;
  rating: GameRating | null;
  /** 第六案通关后的终局抉择：loop=闭环绝望 / escape=逃出揭穿 */
  endingChoice?: GameEndingChoice;
}

export interface CaseClueDef {
  id: string;
  partId: string;
  actionLabel: string;
  kind: 'inspect' | 'experiment';
  category: ClueCategory;
  title: string;
  content: string;
  minExplode: number;
  requires: string[];
  /** 跨案关联线索：所指向的另一宗案件 */
  crossCaseId?: string;
  /** 需该案已有勘验进度才可回收 */
  requiresCase?: string;
}

export interface CaseSlotDef {
  id: string;
  label: string;
  options: string[];
  answer: string[];
}

export interface CaseNodeDef {
  id: string;
  title: string;
  prompt: string;
  kind: 'choice' | 'order';
  slots: CaseSlotDef[];
  orderItems: { id: string; label: string }[];
  answerOrder: string[];
  evidenceGroups: string[][];
  maxEvidence: number;
  hints: string[];
  wrongFeedback: string;
}

export interface CaseThreadDef {
  triggerClueId: string;
  traceTitle: string;
  trace: string;
  memoryTitle: string;
  memory: string;
}

export interface CaseDef {
  id: string;
  index: number;
  summary: string;
  difficulty: number;
  durationHint: string;
  viewer: SceneViewerKind;
  meta: Omit<GameCaseInfo, 'id' | 'index' | 'difficulty' | 'durationHint'>;
  parts: GamePart[];
  clues: CaseClueDef[];
  nodes: CaseNodeDef[];
  truth: GameTruth;
  thread: CaseThreadDef;
}

function hasDuplicate(values: string[]): string | null {
  const seen = new Set<string>();
  for (const value of values) {
    if (seen.has(value)) return value;
    seen.add(value);
  }
  return null;
}

function hasPrerequisiteCycle(clues: CaseClueDef[]): boolean {
  const byId = new Map(clues.map((clue) => [clue.id, clue]));
  const state = new Map<string, number>();
  const visit = (id: string): boolean => {
    const status = state.get(id) ?? 0;
    if (status === 1) return true;
    if (status === 2) return false;
    state.set(id, 1);
    const clue = byId.get(id);
    for (const dependency of clue?.requires ?? []) {
      if (byId.has(dependency) && visit(dependency)) return true;
    }
    state.set(id, 2);
    return false;
  };
  return clues.some((clue) => visit(clue.id));
}

function isFiniteNumberArray(value: unknown, minLength = 1): boolean {
  return (
    Array.isArray(value) &&
    value.length >= minLength &&
    value.every(
      (item) => typeof item === 'number' && Number.isFinite(item),
    )
  );
}

export function validateCaseDefs(defs: CaseDef[]): void {
  const errors: string[] = [];
  const caseIds = defs.map((item) => item.id);
  const caseIdSet = new Set(caseIds);
  const duplicateCase = hasDuplicate(caseIds);
  if (duplicateCase) errors.push(`重复案件编号：${duplicateCase}`);

  for (const def of defs) {
    const prefix = `[${def.id}]`;
    if (!def.viewer || !['car', 'primitive'].includes(def.viewer)) {
      errors.push(`${prefix} viewer 配置缺失或不受支持`);
    }
    if (!def.meta?.title || !def.meta?.brief || !def.meta?.initialReport) {
      errors.push(`${prefix} meta 必填文案缺失`);
    }
    if (!def.meta?.directive || !def.meta?.handlerNote) {
      errors.push(`${prefix} meta 缺少派单指令或档案室批注`);
    }
    if (
      !def.thread?.triggerClueId ||
      !def.thread?.traceTitle ||
      !def.thread?.trace ||
      !def.thread?.memoryTitle ||
      !def.thread?.memory
    ) {
      errors.push(`${prefix} 暗线 thread 配置缺失`);
    }
    if (!def.truth?.summary || !Array.isArray(def.truth.timeline)) {
      errors.push(`${prefix} truth 配置缺失`);
    }

    const partIds = def.parts.map((part) => part.id);
    const duplicatePart = hasDuplicate(partIds);
    if (duplicatePart) errors.push(`${prefix} 重复部件编号：${duplicatePart}`);
    if (partIds.includes('ENV')) {
      errors.push(`${prefix} ENV 为保留编号，不能出现在 parts 中`);
    }
    const partIdSet = new Set(partIds);
    for (const part of def.parts) {
      if (
        !part.id ||
        !part.name ||
        !part.zone ||
        !isFiniteNumberArray(part.position, 3) ||
        !isFiniteNumberArray(part.explode, 3)
      ) {
        errors.push(`${prefix} 部件 ${part.id || '?'} 基础字段缺失`);
        continue;
      }
      if (
        part.explodeStage !== undefined &&
        (!Number.isFinite(part.explodeStage) || part.explodeStage < 0)
      ) {
        errors.push(`${prefix} 部件 ${part.id} explodeStage 非法`);
      }
      if (part.model) {
        if (!(VICTIM_MODEL_KINDS as readonly string[]).includes(part.model.kind)) {
          errors.push(`${prefix} 部件 ${part.id} 人物模型 kind 非法`);
        }
        if (!(VICTIM_MODEL_POSES as readonly string[]).includes(part.model.pose)) {
          errors.push(`${prefix} 部件 ${part.id} 人物模型 pose 非法`);
        }
        if (
          part.model.rotation !== undefined &&
          !isFiniteNumberArray(part.model.rotation, 3)
        ) {
          errors.push(`${prefix} 部件 ${part.id} 人物模型 rotation 非法`);
        }
        if (part.model.blood) {
          if (!isFiniteNumberArray(part.model.blood.position, 3)) {
            errors.push(`${prefix} 部件 ${part.id} 血迹 position 非法`);
          }
          if (!isFiniteNumberArray(part.model.blood.size, 1)) {
            errors.push(`${prefix} 部件 ${part.id} 血迹 size 非法`);
          }
        }
      }
      if (def.viewer === 'primitive') {
        if (!Array.isArray(part.visuals) || part.visuals.length === 0) {
          errors.push(`${prefix} 部件 ${part.id} 缺少 visuals`);
          continue;
        }
        for (const visual of part.visuals) {
          if (!(SCENE_SHAPES as readonly string[]).includes(visual.shape)) {
            errors.push(`${prefix} 部件 ${part.id} 含非法 shape：${visual.shape}`);
          }
          if (!isFiniteNumberArray(visual.size, 1)) {
            errors.push(`${prefix} 部件 ${part.id} visual.size 非法`);
          }
          if (
            visual.position !== undefined &&
            !isFiniteNumberArray(visual.position, 3)
          ) {
            errors.push(`${prefix} 部件 ${part.id} visual.position 非法`);
          }
          if (
            visual.rotation !== undefined &&
            !isFiniteNumberArray(visual.rotation, 3)
          ) {
            errors.push(`${prefix} 部件 ${part.id} visual.rotation 非法`);
          }
        }
      }
    }

    const clueIds = def.clues.map((clue) => clue.id);
    const duplicateClue = hasDuplicate(clueIds);
    if (duplicateClue) errors.push(`${prefix} 重复线索编号：${duplicateClue}`);
    const clueIdSet = new Set(clueIds);
    if (def.thread?.triggerClueId && !clueIdSet.has(def.thread.triggerClueId)) {
      errors.push(
        `${prefix} 暗线触发线索不存在：${def.thread.triggerClueId}`,
      );
    }
    for (const clue of def.clues) {
      if (!clue.id || !clue.title || !clue.content || !clue.actionLabel) {
        errors.push(`${prefix} 线索 ${clue.id || '?'} 文案字段缺失`);
      }
      if (clue.partId !== 'ENV' && !partIdSet.has(clue.partId)) {
        errors.push(`${prefix} 线索 ${clue.id} 引用了不存在的部位 ${clue.partId}`);
      }
      if (!(CLUE_CATEGORIES as readonly string[]).includes(clue.category)) {
        errors.push(`${prefix} 线索 ${clue.id} 类别非法：${clue.category}`);
      }
      if (!(clue.minExplode >= 0 && clue.minExplode <= 1)) {
        errors.push(`${prefix} 线索 ${clue.id} minExplode 越界`);
      }
      if (def.viewer === 'primitive' && clue.minExplode <= 0) {
        errors.push(
          `${prefix} 线索 ${clue.id} 需在拆解后才显示，minExplode 必须大于 0`,
        );
      }
      for (const dependency of clue.requires) {
        if (!clueIdSet.has(dependency)) {
          errors.push(`${prefix} 线索 ${clue.id} 前置线索不存在：${dependency}`);
        }
        if (dependency === clue.id) {
          errors.push(`${prefix} 线索 ${clue.id} 不应依赖自身`);
        }
      }
      if (clue.crossCaseId !== undefined) {
        if (!caseIdSet.has(clue.crossCaseId)) {
          errors.push(
            `${prefix} 线索 ${clue.id} 跨案关联指向未知案件：${clue.crossCaseId}`,
          );
        }
        if (clue.crossCaseId === def.id) {
          errors.push(`${prefix} 线索 ${clue.id} 跨案关联不应指向本案`);
        }
      }
      if (clue.requiresCase !== undefined) {
        if (!caseIdSet.has(clue.requiresCase)) {
          errors.push(
            `${prefix} 线索 ${clue.id} 勘验前置案件不存在：${clue.requiresCase}`,
          );
        }
        if (clue.requiresCase === def.id) {
          errors.push(`${prefix} 线索 ${clue.id} 勘验前置案件不应为本案`);
        }
        if (clue.crossCaseId !== clue.requiresCase) {
          errors.push(
            `${prefix} 线索 ${clue.id} 跨案关联与勘验前置案件不一致`,
          );
        }
      }
    }
    if (hasPrerequisiteCycle(def.clues)) {
      errors.push(`${prefix} 线索前置关系存在循环`);
    }

    const nodeIds = def.nodes.map((node) => node.id);
    const duplicateNode = hasDuplicate(nodeIds);
    if (duplicateNode) errors.push(`${prefix} 重复节点编号：${duplicateNode}`);
    for (const node of def.nodes) {
      if (!node.id || !node.title || !node.prompt) {
        errors.push(`${prefix} 节点 ${node.id || '?'} 文案字段缺失`);
      }
      if (node.kind === 'choice') {
        if (!node.slots.length) {
          errors.push(`${prefix} 节点 ${node.id} 缺少结论槽`);
        }
        const slotIds = node.slots.map((slot) => slot.id);
        const dupSlot = hasDuplicate(slotIds);
        if (dupSlot) errors.push(`${prefix} 节点 ${node.id} 重复槽位 ${dupSlot}`);
        for (const slot of node.slots) {
          if (!slot.label || slot.options.length < 2) {
            errors.push(`${prefix} 节点 ${node.id} 槽位 ${slot.id} 选项不足`);
          }
          if (hasDuplicate(slot.options)) {
            errors.push(`${prefix} 节点 ${node.id} 槽位 ${slot.id} 选项重复`);
          }
          if (
            !slot.answer.length ||
            slot.answer.some((item) => !slot.options.includes(item))
          ) {
            errors.push(`${prefix} 节点 ${node.id} 槽位 ${slot.id} 答案不在选项中`);
          }
        }
      } else {
        if (!node.orderItems.length) {
          errors.push(`${prefix} 节点 ${node.id} 缺少排序条目`);
        }
        const itemIds = node.orderItems.map((item) => item.id);
        if (hasDuplicate(itemIds)) {
          errors.push(`${prefix} 节点 ${node.id} 排序条目重复`);
        }
        if (
          node.answerOrder.length !== itemIds.length ||
          hasDuplicate(node.answerOrder) ||
          node.answerOrder.some((id) => !itemIds.includes(id))
        ) {
          errors.push(`${prefix} 节点 ${node.id} answerOrder 非法`);
        }
      }
      if (!Array.isArray(node.evidenceGroups) || node.evidenceGroups.length === 0) {
        errors.push(`${prefix} 节点 ${node.id} 缺少证据组`);
      }
      for (const group of node.evidenceGroups) {
        if (!group.length || group.some((id) => !clueIdSet.has(id))) {
          errors.push(`${prefix} 节点 ${node.id} 证据组含未知线索`);
        }
        if (group.length > node.maxEvidence) {
          errors.push(`${prefix} 节点 ${node.id} 证据组大于 maxEvidence`);
        }
      }
      if (
        !(node.maxEvidence >= node.evidenceGroups.length) ||
        !(node.maxEvidence >= 1)
      ) {
        errors.push(`${prefix} 节点 ${node.id} maxEvidence 过小`);
      }
      if (!node.hints.length) {
        errors.push(`${prefix} 节点 ${node.id} 缺少提示`);
      }
      if (!node.wrongFeedback) {
        errors.push(`${prefix} 节点 ${node.id} 缺少错误反馈`);
      }
    }

    if (!def.truth || !def.truth.replay?.length) {
      errors.push(`${prefix} 缺少真相回放步骤`);
    } else {
      for (const step of def.truth.replay) {
        if (step.partId && !partIdSet.has(step.partId)) {
          errors.push(`${prefix} 真相回放引用了未知部件 ${step.partId}`);
        }
        if (!(step.explode >= 0 && step.explode <= 1)) {
          errors.push(`${prefix} 真相回放 explode 越界`);
        }
      }
    }
  }

  if (errors.length > 0) {
    throw new Error(`案件配置校验失败：\n- ${errors.join('\n- ')}`);
  }
}
