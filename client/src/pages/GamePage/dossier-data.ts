export interface DossierUnlock {
  type: 'always' | 'case' | 'final' | 'sixth';
  caseId?: string;
}

export interface Dossier {
  id: string;
  name: string;
  codename: string;
  role: string;
  status: string;
  bio: string;
  unlock: DossierUnlock;
}

export const DOSSIERS: Dossier[] = [
  {
    id: 'agent-07',
    name: '0-7',
    codename: '档案室新入职特工',
    role: '新入职员工 / 外勤侦办',
    status: '在职 · 新入职',
    bio: '你是刚入职档案室的新员工，工牌编号 0-7。职责是侦办密封空间命案并归档结案。其余履历暂不开放。',
    unlock: { type: 'always' },
  },
  {
    id: 'agent-07-true',
    name: '0-7（真实）',
    codename: '0 号特工 · 原名已抹除',
    role: '受试体 / 屏幕前的人',
    status: '记忆清除 · 第 7 次',
    bio: '你醒来时工牌上只有编号 0-7，不记得自己是谁。局里说你心甘情愿签了字。你连续侦办五宗密封空间命案，总在结案前试图把消息带出去——然后被带回档案室最里面那间办公室，按下清除键，再以新人身份醒来。屏幕前的人，就是你。',
    unlock: { type: 'sixth' },
  },
  {
    id: 'cheng-yuan',
    name: '程远',
    codename: '前外勤特工 K-17（已封存）',
    role: '新能源专修店合伙人',
    status: '已归档 · 第 01 案',
    bio: '患糖尿病，店铺资金紧张，正与妻子办理离婚。曾三次申请调离外勤，理由一栏被涂黑。死前试图把一张存储卡送出地面，卡已回收。他是和你一起长大的前特工，是曾经试图逃出这栋楼的人。',
    unlock: { type: 'case', caseId: 'case-01' },
  },
  {
    id: 'zhou-qiming',
    name: '周启明',
    codename: '前特工（编号已封存）',
    role: '电梯维保负责人',
    status: '已归档 · 第 02 案',
    bio: '死在十四层空轿厢中央，颅脑钝器伤。维保技师罗启航伪造制动器记录，借检修模式把轿厢升上十五层离开。周启明曾试图把本局对外通讯频段递出去，那段频率写在复检报告里，随后被抽走。',
    unlock: { type: 'case', caseId: 'case-02' },
  },
  {
    id: 'shao-ming',
    name: '邵明',
    codename: '前特工（编号已封存）',
    role: '冷链物流园值班员',
    status: '已归档 · 第 03 案',
    bio: '死在零下十八度的三号冷库门内，安全推杆被浇水冻结。叉车司机齐海偷卖冻品，经传递窗爬入四号空库离开。邵明曾试图在结霜玻璃前留下信号，那个穿灰大衣的男人比他早到一步。',
    unlock: { type: 'case', caseId: 'case-03' },
  },
  {
    id: 'he-chuan',
    name: '贺川',
    codename: '前特工（编号已封存）',
    role: '雪山营地摄影师',
    status: '已归档 · 第 04 案',
    bio: '死在四门反锁的房车卧铺，一氧化碳中毒，报警器电池被提前拆走。合伙人梁牧挪用 46 万，用方形雪块堵死暖风外部进气口，夜里未进车。贺川曾试图把消息带出雪山，降雪覆盖了所有脚印。',
    unlock: { type: 'case', caseId: 'case-04' },
  },
  {
    id: 'lu-weicheng',
    name: '陆维诚',
    codename: '前审讯记录员 K-02（已封存）',
    role: '云岭索道安全总监',
    status: '已归档 · 第 05 案',
    bio: '死在半空吊厢座椅上，后脑钝器伤。维修班长冯振伪造抱索器探伤记录，从座椅下地板检修口钻回地沟离开。陆维诚经手过 0 号特工每一次问询记录，复检报告第 14 页写着本局对外通讯频率——那一页已抽走。',
    unlock: { type: 'case', caseId: 'case-05' },
  },
  {
    id: 'kuang-ming',
    name: '邝明',
    codename: '档案室副主管',
    role: '每份派单末尾的手写签名',
    status: '调离已批准 · 密封层 0 → 0-B',
    bio: '他想借 0-7 的手搅浑水，拿走真正的门禁卡，在所有人目光被拖进案卷时走向写着“出口”的门。可门后没有外面——他被换到了下一间一模一样的档案室。他不是操盘者，他只是另一轮里试图外逃的人。',
    unlock: { type: 'final' },
  },
  {
    id: 'agent-08',
    name: '0-8',
    codename: '下一轮受试体',
    role: '对面座位上的新人',
    status: '已就位 · 等待入职',
    bio: '他抬起头看你，眼神干净、茫然，像一面还没写下任何东西的墙。他不记得自己是谁，只记得自己心甘情愿签了字。第一份卷宗已经放在他桌上。他会读到那张留在第一间房里的纸。',
    unlock: { type: 'sixth' },
  },
  {
    id: 'the-bureau',
    name: '局里 / 系统',
    codename: '这栋楼本身',
    role: '真正的操盘者',
    status: '无脸 · 无署名',
    bio: '局里从不亲自杀人，只负责把一个人放到另一个人伸手能够到的地方，然后看着他们互相毁灭。它让你以为门在那边，让你以为还有外面。监控墙一层套一层没有尽头，广播没有署名——它是这栋楼自己在说话。',
    unlock: { type: 'sixth' },
  },
];

export function isDossierUnlocked(
  dossier: Dossier,
  solvedCaseIds: string[],
  sixthSolved: boolean,
): boolean {
  switch (dossier.unlock.type) {
    case 'always':
      return true;
    case 'case':
      return dossier.unlock.caseId
        ? solvedCaseIds.includes(dossier.unlock.caseId)
        : false;
    case 'final':
      return ['case-01', 'case-02', 'case-03', 'case-04', 'case-05'].every(
        (id) => solvedCaseIds.includes(id),
      );
    case 'sixth':
      return sixthSolved;
    default:
      return false;
  }
}