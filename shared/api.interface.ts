/* 前后端共享类型 —— 《密闭空间》本格推理游戏 */

export const GAME_RATINGS = ['S', 'A', 'B'] as const;
export type GameRating = (typeof GAME_RATINGS)[number];

export const CLUE_CATEGORIES = [
  '现场痕迹',
  '物证',
  '电子数据',
  '调查记录',
  '结构实验',
] as const;
export type ClueCategory = (typeof CLUE_CATEGORIES)[number];

export type ClueCategoryFilter = ClueCategory | '全部';

export interface GameCaseSummary {
  id: string;
  index: number;
  title: string;
  subtitle: string;
  location: string;
  time: string;
  summary: string;
  difficulty: number;
  durationHint: string;
  available: boolean;
  solved: boolean;
  rating: GameRating | null;
  foundClues: number;
}

export const SCENE_VIEWER_KINDS = ['car', 'primitive'] as const;
export type SceneViewerKind = (typeof SCENE_VIEWER_KINDS)[number];

export const SCENE_SHAPES = [
  'box',
  'cylinder',
  'cone',
  'sphere',
  'torus',
] as const;
export type SceneShape = (typeof SCENE_SHAPES)[number];

export interface SceneVisual {
  shape: SceneShape;
  size: number[];
  position?: number[];
  rotation?: number[];
  color?: string;
  opacity?: number;
  metalness?: number;
  roughness?: number;
  wireframe?: boolean;
  texture?: string;
  textureScale?: number;
  rounded?: number;
  emissive?: string;
  emissiveIntensity?: number;
}

export const VICTIM_MODEL_KINDS = ['zhou', 'shao', 'he', 'lu'] as const;
export type VictimModelKind = (typeof VICTIM_MODEL_KINDS)[number];

export const VICTIM_MODEL_POSES = ['supine', 'side', 'seated'] as const;
export type VictimModelPose = (typeof VICTIM_MODEL_POSES)[number];

export interface GamePartModelBlood {
  shape?: 'box' | 'cylinder';
  size: number[];
  position: number[];
  rotation?: number[];
  color?: string;
  opacity?: number;
}

export interface GamePartModel {
  kind: VictimModelKind;
  pose: VictimModelPose;
  rotation?: number[];
  scale?: number;
  roll?: number;
  tint?: string;
  blood?: GamePartModelBlood;
}

export interface GamePart {
  id: string;
  name: string;
  zone: string;
  type: string;
  position: number[];
  explode: number[];
  /** 拆解层级：0=最外层先拆，数值越大越靠内、越晚拆 */
  explodeStage?: number;
  visuals?: SceneVisual[];
  shell?: boolean;
  model?: GamePartModel;
}

export interface GameVictim {
  name: string;
  age: number;
  identity: string;
  note: string;
}

export interface GameSuspect {
  name: string;
  relation: string;
  statement: string;
}

export interface GameCaseInfo {
  id: string;
  index: number;
  title: string;
  subtitle: string;
  location: string;
  time: string;
  difficulty: number;
  durationHint: string;
  brief: string;
  objective: string;
  initialReport: string;
  directive: string;
  handlerNote: string;
  victim: GameVictim;
  suspects: GameSuspect[];
}

export interface GameClue {
  id: string;
  partId: string;
  title: string;
  content: string;
  category: ClueCategory;
  source: string;
  crossCaseId?: string;
  requiresCase?: string;
}

export interface GameInteraction {
  id: string;
  partId: string;
  label: string;
  kind: 'inspect' | 'experiment';
  category: ClueCategory;
  minExplode: number;
  requires: string[];
  found: boolean;
  crossCaseId?: string;
  requiresCase?: string;
}

export interface DeductionSlotPublic {
  id: string;
  label: string;
  options: string[];
}

export interface DeductionOrderItem {
  id: string;
  label: string;
}

export type DeductionVerdict = 'ok' | 'weak' | 'wrong';

export interface DeductionNodePublic {
  id: string;
  title: string;
  prompt: string;
  kind: 'choice' | 'order';
  slots: DeductionSlotPublic[];
  orderItems: DeductionOrderItem[];
  minEvidence: number;
  maxEvidence: number;
  hintsRevealed: string[];
  hintTotal: number;
  locked: boolean;
  values: Record<string, string>;
  order: string[];
  evidence: string[];
  note: string;
  lastVerdict: DeductionVerdict | null;
  lastFeedback: string;
}

export interface GameTruthStep {
  time: string;
  title: string;
  text: string;
}

export interface GameReplayStep {
  partId: string | null;
  explode: number;
  text: string;
}

export interface GameTruth {
  summary: string;
  timeline: GameTruthStep[];
  replay: GameReplayStep[];
}

export interface GameProgressInfo {
  foundClues: number;
  totalClues: number;
  lockedNodes: number;
  totalNodes: number;
  misjudgments: number;
  hintsUsed: number;
  solved: boolean;
  rating: GameRating | null;
}

export interface GameCaseState {
  viewer: SceneViewerKind;
  meta: GameCaseInfo;
  parts: GamePart[];
  interactions: GameInteraction[];
  clues: GameClue[];
  nodes: DeductionNodePublic[];
  progress: GameProgressInfo;
  truth: GameTruth | null;
}

export interface GameThreadFragmentPublic {
  caseId: string;
  caseIndex: number;
  caseTitle: string;
  traceTitle: string;
  memoryTitle: string;
  traceUnlocked: boolean;
  memoryUnlocked: boolean;
  trace: string | null;
  memory: string | null;
}

export const GAME_ENDING_CHOICES = ['loop', 'escape'] as const;
export type GameEndingChoice = (typeof GAME_ENDING_CHOICES)[number];
export const isGameEndingChoice = (v: string): v is GameEndingChoice =>
  (GAME_ENDING_CHOICES as readonly string[]).includes(v);
export const GAME_ENDING_CHOICE_LABELS: Record<GameEndingChoice, string> = {
  loop: '按下清除键 · 回到闭环',
  escape: '带证据走出 · 揭穿并逃出',
};

export interface GameEndingChoiceRequest {
  choice: GameEndingChoice;
}

export interface GameEndingRecord {
  label: string;
  text: string;
}

export interface GameFinalEnding {
  kicker: string;
  title: string;
  subtitle: string;
  paragraphs: string[];
  records: GameEndingRecord[];
  finalLines: string[];
}

export interface GameThreadOverview {
  fragments: GameThreadFragmentPublic[];
  traceCount: number;
  memoryCount: number;
  totalCases: number;
  finalUnlocked: boolean;
  ending: GameFinalEnding | null;
  sixthUnlocked: boolean;
  sixthSolved: boolean;
  sixthEnding: GameFinalEnding | null;
  crossFound: number;
  crossTotal: number;
  exposeReady: boolean;
  endingChoice: GameEndingChoice | null;
}

export const GAME_RETRIEVAL_CLEARANCES = [0, 1, 2] as const;
export type GameRetrievalClearance =
  (typeof GAME_RETRIEVAL_CLEARANCES)[number];

export interface GameRetrievalRequest {
  query: string;
}

export interface GameRetrievalRecord {
  id: string;
  title: string;
  body: string;
  clearance: GameRetrievalClearance;
  keywords: string[];
}

export const GAME_RETRIEVAL_WARNING_KINDS = ['system', 'superior'] as const;
export type GameRetrievalWarningKind =
  (typeof GAME_RETRIEVAL_WARNING_KINDS)[number];

export interface GameRetrievalWarning {
  kind: GameRetrievalWarningKind;
  text: string;
  requiredClearance: GameRetrievalClearance;
}

export interface GameRetrievalResult {
  query: string;
  records: GameRetrievalRecord[];
  warnings: GameRetrievalWarning[];
  unlockedTraceCaseIds: string[];
  clearance: GameRetrievalClearance;
  thread: GameThreadOverview;
}

export const GAME_ACHIEVEMENTS = [
  {
    id: 'first_close',
    title: '首次归档',
    description: '完成第一宗密封空间案件。',
  },
  {
    id: 's_rank',
    title: '完美推理',
    description: '任一案件获得 S 评级（零误判、零提示）。',
  },
  {
    id: 'no_misjudge',
    title: '零误判',
    description: '任一案件在没有任何误判的情况下结案。',
  },
  {
    id: 'clue_hunter',
    title: '线索猎人',
    description: '任一案件发现全部线索。',
  },
  {
    id: 'thread_complete',
    title: '没有外面',
    description: '集齐五枚记忆残片，揭开密封层 0 的真相。',
  },
  {
    id: 'all_s',
    title: '密封层大师',
    description: '五宗案件全部获得 S 评级。',
  },
  {
    id: 'sixth_unlocked',
    title: '第七扇门',
    description: '解锁第六案——档案室最里面的那间办公室。',
  },
  {
    id: 'sixth_solved',
    title: '屏幕前的人',
    description: '通关第六案，解开自己身上的谜团。',
  },
  {
    id: 'full_clear',
    title: '闭环',
    description: '六宗案件全部结案。',
  },
] as const;

export type GameAchievementId = (typeof GAME_ACHIEVEMENTS)[number]['id'];

export interface GameAchievementPublic {
  id: GameAchievementId;
  /** 未解锁时为遮蔽占位（██████），解锁后返回真实成就名称 */
  title: string;
  /** 未解锁时为保密说明，解锁后返回真实达成细节 */
  description: string;
  unlocked: boolean;
}

export interface GameAchievementsOverview {
  achievements: GameAchievementPublic[];
  unlockedCount: number;
  totalCount: number;
}

export interface GameInspectRequest {
  interactionId: string;
  explode: number;
}

export interface GameInspectResponse {
  state: GameCaseState;
  clue: GameClue | null;
  alreadyFound: boolean;
}

export interface GameDeduceRequest {
  nodeId: string;
  slots?: Record<string, string>;
  order?: string[];
  evidence?: string[];
  note?: string;
}

export interface GameDeduceResponse {
  state: GameCaseState;
  solvedNow: boolean;
}

export interface GameHintRequest {
  nodeId: string;
}
