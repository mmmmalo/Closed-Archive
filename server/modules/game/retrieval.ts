import type {
  GameRetrievalClearance,
  GameRetrievalRecord,
  GameRetrievalWarning,
} from '@shared/api.interface';
import { CASE_DEFS, THREAD_CASE_IDS, type CaseDef } from './game-cases';

/** 进度视图：只需暗线解锁与结案状态，与 service 的 CaseProgressRecord 结构兼容 */
export interface RetrievalProgressEntry {
  foundClues: string[];
  solved?: boolean;
}

export type RetrievalProgress = Record<string, RetrievalProgressEntry>;

export interface RetrievalRecordDef {
  id: string;
  keywords: string[];
  title: string;
  body: string;
  clearance: GameRetrievalClearance;
  /** clearance=1 的条目所属案件：该案 trace 解锁或结案后可读 */
  caseId?: string;
  /** 仅结案后可读（memory 残片） */
  requiresSolved?: boolean;
}

export interface TraceQueryRule {
  caseId: string;
  keywords: string[];
}

export interface RetrievalQueryOutcome {
  records: GameRetrievalRecord[];
  warnings: GameRetrievalWarning[];
  unlockedTraceCaseIds: string[];
  clearance: GameRetrievalClearance;
}

const SYSTEM_WARNING_TEXT = '系统：权限不足 · 该条目属受限档案';
const SUPERIOR_WARNING_TEXT =
  '邝明：0-7，不要越界。卷宗之外的人与事，不在你的权限内。';

const THREAD_DEFS: CaseDef[] = CASE_DEFS.filter((def: CaseDef) =>
  (THREAD_CASE_IDS as readonly string[]).includes(def.id),
);

/** 各案暗线（trace）关键词：命中即可在检索系统推进该案暗线 */
const CASE_TRACE_KEYWORDS: Record<string, string[]> = {
  'case-01': [
    '监控 雪花',
    '监控雪花',
    '雪花',
    'b2 立柱',
    'b2立柱',
    '立柱',
    '灰大衣',
    '没封口的圆',
    'c_surveillance',
    '22:41',
    '左手腕',
    '旧疤',
  ],
  'case-02': [
    '检修日志',
    '只读访问',
    '0-0 只读',
    '0-0',
    '黑屏',
    'c2_log',
    '21:41',
    '检修口',
    '没封口的圆',
  ],
  'case-03': [
    '结霜玻璃',
    '冷库玻璃',
    '玻璃上的霜',
    '温度探头',
    '温度 尖峰',
    'c3_sensor',
    '21:39',
    '玻璃 0',
  ],
  'case-04': [
    '制式靴印',
    '靴印',
    '雪地 靴印',
    '雪地靴印',
    '浅坑',
    '防滑靴',
    'c4_snow',
    '十一分钟',
  ],
  'case-05': [
    '闸机',
    '站房玻璃',
    '玻璃反光',
    '通行编号',
    '0-0 通行',
    '0-0',
    'c5_camera',
    '04:58',
  ],
};

const PUBLIC_RECORDS: RetrievalRecordDef[] = [
  {
    id: 'pub-case-01',
    keywords: [
      '上锁的车厢',
      '澜庭',
      'b2',
      '程远',
      '韩松',
      '林蔓',
      '小周',
      '车库',
      '纯电轿车',
      'case-01',
      '0-01',
    ],
    title: '案件档案 0-01 · 上锁的车厢',
    body: '案发地：澜庭小区 B2 地下车库。死者：程远（新能源专修店合伙人）。关联人员：韩松（合伙人 / 技术负责人）、林蔓（程远妻子）、小周（被开除的学徒）。状态：密封空间命案，待归档。',
    clearance: 0,
  },
  {
    id: 'pub-case-02',
    keywords: [
      '十四层的空轿厢',
      '德胜里',
      '1 号电梯',
      '1号电梯',
      '电梯',
      '周启明',
      '罗启航',
      '苏婉',
      '陈国栋',
      'case-02',
      '0-02',
    ],
    title: '案件档案 0-02 · 十四层的空轿厢',
    body: '案发地：德胜里 3 号楼 · 1 号电梯（停在 14 层）。死者：周启明（电梯维保公司片区负责人）。关联人员：罗启航（电梯维保技师）、苏婉（13 层住户）、陈国栋（物业主任）。状态：密封空间命案，待归档。',
    clearance: 0,
  },
  {
    id: 'pub-case-03',
    keywords: [
      '零下十八度',
      '冷库',
      '石门',
      '3 号冷库',
      '3号冷库',
      '邵明',
      '齐海',
      '鲁斌',
      '唐婉',
      'case-03',
      '0-03',
    ],
    title: '案件档案 0-03 · 零下十八度',
    body: '案发地：石门冷链物流园 · 3 号冷库。死者：邵明（3 号冷库夜班主管）。关联人员：齐海（夜班叉车司机）、鲁斌（制冷维修工）、唐婉（质检员）。状态：密封空间命案，待归档。',
    clearance: 0,
  },
  {
    id: 'pub-case-04',
    keywords: [
      '雪地里的房车',
      '房车',
      '折多山',
      '7 号营位',
      '7号营位',
      '贺川',
      '梁牧',
      '白露',
      '顾青',
      'case-04',
      '0-04',
    ],
    title: '案件档案 0-04 · 雪地里的房车',
    body: '案发地：折多山露营区 · 7 号营位。死者：贺川（自由摄影师 / 房车车主）。关联人员：梁牧（营地合伙人）、白露（同行摄影师）、顾青（房车租赁公司员工）。状态：密封空间命案，待归档。',
    clearance: 0,
  },
  {
    id: 'pub-case-05',
    keywords: [
      '悬在空中的包厢',
      '云岭',
      '索道',
      '07 号吊厢',
      '07号吊厢',
      '吊厢',
      '陆维诚',
      '冯振',
      '乔岚',
      '赵一帆',
      'case-05',
      '0-05',
    ],
    title: '案件档案 0-05 · 悬在空中的包厢',
    body: '案发地：云岭索道 · 2 号至 3 号支架之间（07 号吊厢）。死者：陆维诚（云岭索道安全总监）。关联人员：冯振（索道维修班长）、乔岚（运营主管）、赵一帆（缆车操作员）。状态：密封空间命案，待归档。',
    clearance: 0,
  },
  {
    id: 'pub-case-06',
    keywords: ['0-06', 'case-06', '第六案'],
    title: '案件档案 0-06 · 未归档',
    body: '案件编号 0-06。卷宗封存中，五宗案件全部归档后方可调阅。',
    clearance: 0,
  },
  {
    id: 'pub-directory',
    keywords: ['邝明', '副主管', '上级', '派单', '档案室 主管'],
    title: '档案室人事登记 · 邝明',
    body: '邝明，档案室副主管。历次派单末尾署名。负责 0-7 的入职登记与归档审核。',
    clearance: 0,
  },
  {
    id: 'pub-agent-07',
    keywords: ['0-7', '新特工', '入职', '工牌', '外勤登记'],
    title: '外勤登记 · 0-7',
    body: '代号 0-7，档案室新入职外勤特工。入职时间：第一宗案件派单当日。当前权限：仅限公开卷宗。',
    clearance: 0,
  },
  {
    id: 'pub-equipment',
    keywords: ['车辆', '设备', '编号', '物证', '索引'],
    title: '涉案车辆与设备编号索引',
    body: '0-01 纯电轿车（澜庭小区车库）；0-02 1 号电梯（德胜里 3 号楼）；0-03 3 号冷库（石门冷链物流园）；0-04 房车（折多山 7 号营位）；0-05 07 号吊厢（云岭索道）。',
    clearance: 0,
  },
  {
    id: 'pub-procedure',
    keywords: ['流程', '归档', '规范', '结案', '评级', '推理'],
    title: '外勤作业规范 · 归档流程',
    body: '外勤须在结案前完成现场勘验与全部推理节点，提交可归档结论。评级：S（零误判零提示）/ A（≤2 误判且 ≤2 提示）/ B。禁止追问卷宗之外的人与事。',
    clearance: 0,
  },
];

const SECRET_RECORDS: RetrievalRecordDef[] = [
  {
    id: 'secret-sealed-layer',
    keywords: [
      '密封层',
      '密封层 0',
      '密封层0',
      '没有外面',
      '0 号档案',
      '0号档案',
      '地下',
      '背景板',
      '温控场景',
    ],
    title: '密封层 0 · 总档',
    body: '密封层 0 位于澜庭小区 B2 地下。五个“案发地”全部位于同一地下层，彼此间隔 4.2 米；所谓城市、雪山、索道，均为可更换背景板与温控场景。档案室没有窗。',
    clearance: 2,
  },
  {
    id: 'secret-no-file-visitor',
    keywords: [
      '无档访客',
      '0-8',
      '灰大衣 无档',
      '查无此人',
      '下一轮受试体',
      '第七扇门',
    ],
    title: '无档访客 · 0-0 与 0-8',
    body: '系统比对结果：查无此人。灰大衣、左手腕旧疤的无档男人，通行编号 0-0，档案被一次次抹掉。0-7 记忆清除次数：7；下一轮受试体 0-8 已在对面座位就位。',
    clearance: 2,
  },
  {
    id: 'secret-memory-wipe',
    keywords: [
      '记忆清除',
      '清除次数',
      '第 7 次',
      '第七次',
      '0 号特工',
      '记忆整理',
      '受试体',
    ],
    title: '0 号特工 · 记忆清除记录',
    body: '历任代号：0-7 / 0-0；记忆清除次数：7；负责案件：全部五宗；备注：每一次都试图在结案前把消息带出去。',
    clearance: 2,
  },
  {
    id: 'secret-exit-door',
    keywords: ['出口', '调离', '门禁卡', '调离审批', '密封层 0-b', '0-b', '0b 层'],
    title: '调离审批 · 出口',
    body: '邝明调离审批：目的地 密封层 0-B，状态 已执行。他带走的门禁卡只对下一间档案室有效。门后没有外面。',
    clearance: 2,
  },
];

function buildThreadRecords(def: CaseDef): RetrievalRecordDef[] {
  const traceKeywords: string[] = [
    '无档访客',
    ...(CASE_TRACE_KEYWORDS[def.id] ?? []),
  ];
  return [
    {
      id: `trace-${def.id}`,
      keywords: traceKeywords,
      title: def.thread.traceTitle,
      body: def.thread.trace,
      clearance: 1,
      caseId: def.id,
    },
    {
      id: `memory-${def.id}`,
      keywords: ['残片', '记忆残片'],
      title: def.thread.memoryTitle,
      body: def.thread.memory,
      clearance: 1,
      caseId: def.id,
      requiresSolved: true,
    },
  ];
}

/** 内部检索记录库：公开档案 + 各案暗线条目 + 高权限条目 */
export const RETRIEVAL_RECORDS: RetrievalRecordDef[] = [
  ...PUBLIC_RECORDS,
  ...THREAD_DEFS.flatMap((def: CaseDef) => buildThreadRecords(def)),
  ...SECRET_RECORDS,
];

/** 暗线推进映射：命中关键词且该案 trace 未解锁时，把 triggerClueId 记入 foundClues */
export const TRACE_QUERY_MAP: TraceQueryRule[] = THREAD_DEFS.map(
  (def: CaseDef): TraceQueryRule => ({
    caseId: def.id,
    keywords: ['无档访客', ...(CASE_TRACE_KEYWORDS[def.id] ?? [])],
  }),
);

function normalize(value: string): string {
  return value.toLowerCase().replace(/\s+/g, '');
}

function matchesKeywords(keywords: string[], normalizedQuery: string): boolean {
  if (normalizedQuery.length === 0) return false;
  return keywords.some((keyword: string) => {
    const normalizedKeyword = normalize(keyword);
    return (
      normalizedKeyword.length > 0 && normalizedQuery.includes(normalizedKeyword)
    );
  });
}

function findThreadDef(caseId: string): CaseDef | null {
  return THREAD_DEFS.find((def: CaseDef) => def.id === caseId) ?? null;
}

function isCaseSolved(progress: RetrievalProgress, caseId: string): boolean {
  return progress[caseId]?.solved === true;
}

function isTraceUnlocked(progress: RetrievalProgress, def: CaseDef): boolean {
  const entry = progress[def.id];
  if (!entry) return false;
  return entry.foundClues.includes(def.thread.triggerClueId);
}

function computeClearance(progress: RetrievalProgress): GameRetrievalClearance {
  const finalUnlocked = THREAD_DEFS.every((def: CaseDef) =>
    isCaseSolved(progress, def.id),
  );
  if (finalUnlocked) return 2;
  const hasTraceAccess = THREAD_DEFS.some(
    (def: CaseDef) =>
      isTraceUnlocked(progress, def) || isCaseSolved(progress, def.id),
  );
  return hasTraceAccess ? 1 : 0;
}

function canAccessRecord(
  record: RetrievalRecordDef,
  progress: RetrievalProgress,
  clearance: GameRetrievalClearance,
): boolean {
  if (record.clearance === 0) return true;
  if (record.clearance === 2) return clearance >= 2;
  const caseId = record.caseId;
  if (!caseId) return clearance >= 1;
  if (record.requiresSolved === true) return isCaseSolved(progress, caseId);
  const def = findThreadDef(caseId);
  if (!def) return isCaseSolved(progress, caseId);
  return isCaseSolved(progress, caseId) || isTraceUnlocked(progress, def);
}

function unlockTracesForQuery(
  progress: RetrievalProgress,
  normalizedQuery: string,
): string[] {
  const unlocked: string[] = [];
  for (const rule of TRACE_QUERY_MAP) {
    const def = findThreadDef(rule.caseId);
    if (!def) continue;
    if (isTraceUnlocked(progress, def)) continue;
    if (!matchesKeywords(rule.keywords, normalizedQuery)) continue;
    const entry = progress[rule.caseId];
    if (entry) {
      entry.foundClues.push(def.thread.triggerClueId);
    } else {
      progress[rule.caseId] = {
        foundClues: [def.thread.triggerClueId],
      };
    }
    unlocked.push(rule.caseId);
  }
  return unlocked;
}

function buildWarnings(
  requiredClearance: GameRetrievalClearance,
): GameRetrievalWarning[] {
  return [
    {
      kind: 'system',
      text: SYSTEM_WARNING_TEXT,
      requiredClearance,
    },
    {
      kind: 'superior',
      text: SUPERIOR_WARNING_TEXT,
      requiredClearance,
    },
  ];
}

export function queryRetrieval(
  progress: RetrievalProgress,
  rawQuery: string,
): RetrievalQueryOutcome {
  const query = typeof rawQuery === 'string' ? rawQuery.trim() : '';
  const normalizedQuery = normalize(query);
  if (normalizedQuery.length === 0) {
    return {
      records: [],
      warnings: [],
      unlockedTraceCaseIds: [],
      clearance: computeClearance(progress),
    };
  }
  const unlockedTraceCaseIds = unlockTracesForQuery(progress, normalizedQuery);
  const clearance = computeClearance(progress);
  const records: GameRetrievalRecord[] = [];
  let blockedClearance: GameRetrievalClearance = 0;
  for (const record of RETRIEVAL_RECORDS) {
    if (!matchesKeywords(record.keywords, normalizedQuery)) continue;
    if (canAccessRecord(record, progress, clearance)) {
      records.push({
        id: record.id,
        title: record.title,
        body: record.body,
        clearance: record.clearance,
        keywords: record.keywords,
      });
      continue;
    }
    if (record.clearance > blockedClearance) {
      blockedClearance = record.clearance;
    }
  }
  const warnings =
    blockedClearance > 0 ? buildWarnings(blockedClearance) : [];
  return { records, warnings, unlockedTraceCaseIds, clearance };
}
