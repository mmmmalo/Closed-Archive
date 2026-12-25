import type { GameCaseSummary, GamePart } from '@shared/api.interface';
import { CAR_CONFIG } from '../car/car-config';
import { validateCaseDefs, type CaseDef } from './case-types';
import { case02 } from './cases/case-02';
import { case03 } from './cases/case-03';
import { case04 } from './cases/case-04';
import { case05 } from './cases/case-05';
import { case06 } from './cases/case-06';

export const THREAD_CASE_IDS = [
  'case-01',
  'case-02',
  'case-03',
  'case-04',
  'case-05',
] as const;
export const SIXTH_CASE_ID = 'case-06';

export type {
  CaseClueDef,
  CaseDef,
  CaseNodeDef,
  CaseSlotDef,
} from './case-types';

const rawCarObjects = CAR_CONFIG.objects as Array<{
  id: string;
  name: string;
  zone: string;
  type: string;
  position: number[];
  explode: number[];
}>;

export const CAR_SCENE_PARTS: GamePart[] = [
  ...rawCarObjects.map((o) => ({
    id: o.id,
    name: o.name,
    zone: o.zone,
    type: o.type,
    position: o.position,
    explode: o.explode,
  })),
  {
    id: 'VICTIM',
    name: '后排遗体',
    zone: '座舱内饰',
    type: 'person',
    position: [-0.86, 0.82, 0.42],
    explode: [-0.1, 1.15, 0.55],
  },
];

const ENV_PART_NAME = '现场环境';

const caseOne: CaseDef = {
  id: 'case-01',
  index: 1,
  summary: '地下车库，一辆四门锁止的纯电轿车，车主死在后排。',
  difficulty: 2,
  durationHint: '约 20–30 分钟',
  viewer: 'car',
  meta: {
    title: '上锁的车厢',
    subtitle: '地下车库 · 纯电轿车密室',
    location: '澜庭小区 B2 地下车库',
    time: '12 月 19 日 深夜',
    brief:
      '清晨六点四十分，澜庭小区 B2 地下车库。一辆纯电轿车四门锁止、车窗紧闭，车主程远倒在后排左侧，车钥匙卡留在中央扶手箱里。车尾紧贴立柱，正好落在监控死角。局里把这宗案子交给你时说：这是你入职后的第一份卷宗，按流程办。',
    objective: '查明密室如何形成、死者的真实死因，并指出凶手与动机。',
    initialReport:
      '现场初检：车门无撬压，车窗无破损，车钥匙在车内。死者手边有一支胰岛素笔，警方初步倾向自杀。卷宗封面盖着一枚褪色印章：0-7 首次外勤。',
    directive:
      '0-7，这是你入职后的第一份外勤。按流程查明密室、死因与凶手，提交可归档的结论。不要追问卷宗之外的人。\n——档案室 · 邝明',
    handlerNote:
      '局内备注：死者程远，前外勤特工 K-17（已封存）。曾三次申请调离外勤，申请理由一栏被涂黑。本案只归档表面死因，不记录其旧编号。',
    victim: {
      name: '程远',
      age: 38,
      identity: '新能源专修店合伙人',
      note: '患有糖尿病。店铺近期资金紧张，正与妻子办理离婚。局内封存编号 K-17——前外勤特工，曾三次申请调离外勤。',
    },
    suspects: [
      {
        name: '韩松',
        relation: '合伙人 / 技术负责人',
        statement: '“昨晚十点以后一直在家，没去过车库。这车的尾门怎么从里面开，我也不清楚。”',
      },
      {
        name: '林蔓',
        relation: '程远的妻子',
        statement: '“最近在谈离婚。昨晚我在朋友家，没联系上他。”',
      },
      {
        name: '小周',
        relation: '被开除的学徒',
        statement: '“他扣了我半个月工资。但我那晚在网吧通宵，没去找他。”',
      },
    ],
  },
  parts: CAR_SCENE_PARTS,
  clues: [
    {
      id: 'c_locked',
      partId: 'DRL',
      actionLabel: '检查四门锁止与车窗',
      kind: 'inspect',
      category: '现场痕迹',
      title: '四门锁止、车窗闭合',
      content:
        '四扇车门均处于锁止位，门缝无撬压痕迹；车窗完全闭合，玻璃无破损。车钥匙卡留在中央扶手箱内。',
      minExplode: 0,
      requires: [],
    },
    {
      id: 'c_roof',
      partId: 'ROOF',
      actionLabel: '检查车顶与风挡玻璃',
      kind: 'inspect',
      category: '现场痕迹',
      title: '顶棚与风挡无破损',
      content:
        '前风挡、侧窗与全景玻璃顶均无破损或开启痕迹，车顶框架未见变形。',
      minExplode: 0.25,
      requires: [],
    },
    {
      id: 'c_autopsy',
      partId: 'VICTIM',
      actionLabel: '检视后排左侧的遗体',
      kind: 'inspect',
      category: '物证',
      title: '尸检初报：左臂后侧的针孔',
      content:
        '死亡时间推定 12 月 19 日 22:30–23:30；死因为外源性胰岛素过量。左臂后侧见一处新鲜注射点——这个位置自己注射很难够到。',
      minExplode: 0.45,
      requires: [],
    },
    {
      id: 'c_pen',
      partId: 'DASH',
      actionLabel: '检查中央扶手箱内的胰岛素笔',
      kind: 'inspect',
      category: '物证',
      title: '胰岛素笔：最大剂量，仅死者指纹',
      content:
        '剂量旋钮拧到最大档，笔芯已用尽；笔身与推键上只有死者的指纹。表面看起来像是死者自行注射。',
      minExplode: 0.45,
      requires: [],
    },
    {
      id: 'c_will',
      partId: 'DASH',
      actionLabel: '检查扶手箱内的文件',
      kind: 'inspect',
      category: '调查记录',
      title: '被误认作遗书的草稿',
      content:
        '一张折叠的借款承诺书草稿，措辞消沉，被现场初步当作遗书；通篇没有提及轻生。',
      minExplode: 0.45,
      requires: [],
    },
    {
      id: 'c_cup',
      partId: 'DASH',
      actionLabel: '检查副驾储物格里的咖啡杯',
      kind: 'inspect',
      category: '物证',
      title: '喝剩的咖啡与另一人的唾液',
      content:
        '副驾储物格里有一只未喝完的纸杯，杯沿检出另一人的唾液 DNA——与韩松一致。',
      minExplode: 0.45,
      requires: [],
    },
    {
      id: 'c_bcm',
      partId: 'DASH',
      actionLabel: '接 OBD 读取车身控制器日志',
      kind: 'inspect',
      category: '电子数据',
      title: 'BCM 日志：23:12 尾门紧急开启',
      content:
        '22:58 副驾占位传感器触发；23:04 副驾离座；23:10 车内中控锁止四门；23:12:07 后备箱紧急开关触发、尾门解锁；23:12:39 尾门关闭并落锁。期间没有钥匙解锁记录。',
      minExplode: 0.45,
      requires: [],
    },
    {
      id: 'c_bluetooth',
      partId: 'DASH',
      actionLabel: '检查车机蓝牙连接记录',
      kind: 'inspect',
      category: '电子数据',
      title: '车机蓝牙：韩松的手机',
      content:
        '22:56 车机蓝牙自动连接名为“韩松”的手机，23:13 断开连接。',
      minExplode: 0.45,
      requires: [],
    },
    {
      id: 'c_seatpos',
      partId: 'SEATR',
      actionLabel: '检查副驾座椅记忆',
      kind: 'inspect',
      category: '现场痕迹',
      title: '副驾靠背 105°，不是车主的设置',
      content:
        '副驾座椅靠背停在 105°，而车机记忆里车主常用位置为 98°；副驾坐垫上有新鲜压痕。',
      minExplode: 0.4,
      requires: [],
    },
    {
      id: 'c_occupancy',
      partId: 'SEATR',
      actionLabel: '读取副驾占位与安全带记录',
      kind: 'inspect',
      category: '电子数据',
      title: '副驾 22:58–23:04 有人',
      content:
        '副驾占位传感器与安全带卡扣记录显示：22:58 至 23:04 期间，副驾座位上有人。',
      minExplode: 0.4,
      requires: [],
    },
    {
      id: 'c_seatback',
      partId: 'SEATB',
      actionLabel: '放倒后排右侧座椅靠背',
      kind: 'inspect',
      category: '现场痕迹',
      title: '后排靠背卡扣半解锁，绒布有膝压痕',
      content:
        '后排右侧靠背的 6/4 解锁卡扣停在半解锁位，靠背绒布上有明显的膝盖压痕——有人从后排钻进了后备箱。',
      minExplode: 0.55,
      requires: [],
    },
    {
      id: 'c_handle',
      partId: 'HATCH',
      actionLabel: '拆开后行李舱侧内衬',
      kind: 'inspect',
      category: '现场痕迹',
      title: '后备箱应急拉手有新鲜刮痕',
      content:
        '拆开侧内衬后可见机械应急拉手：荧光拉环表面有新鲜刮擦，拉索护套内有刚刚被扰动过的灰尘。',
      minExplode: 0.65,
      requires: [],
    },
    {
      id: 'c_exp',
      partId: 'HATCH',
      actionLabel: '结构实验：拉动应急拉手',
      kind: 'experiment',
      category: '结构实验',
      title: '实验：锁止状态下尾门仍可开启',
      content:
        '在四门锁止状态下模拟拉动后备箱机械应急拉手，尾门锁扣随即解开。该拉索不经过中控锁，断电或落锁时都能开启尾门。',
      minExplode: 0.65,
      requires: ['c_handle'],
    },
    {
      id: 'c_footprint',
      partId: 'HATCH',
      actionLabel: '检查后备箱地毯',
      kind: 'inspect',
      category: '现场痕迹',
      title: '43 码防滑工鞋印',
      content:
        '后备箱地毯上留有半枚防滑工鞋印，尺码约 43；死者常穿 40 码。',
      minExplode: 0.65,
      requires: [],
    },
    {
      id: 'c_striker',
      partId: 'HATCH',
      actionLabel: '检查尾门锁扣',
      kind: 'inspect',
      category: '现场痕迹',
      title: '尾门锁舌外侧有反向受力痕',
      content:
        '尾门锁扣的锁舌外侧留有由内向外推开的擦痕，方向与正常从车外关闭尾门时留下的痕迹相反。',
      minExplode: 0.55,
      requires: [],
    },
    {
      id: 'c_surveillance',
      partId: 'ENV',
      actionLabel: '调取车库监控',
      kind: 'inspect',
      category: '调查记录',
      title: '监控：韩松 22:56 进入，23:15 离开',
      content:
        '电梯厅监控显示：韩松 22:56 进入 B2 车库，23:15 离开。车位处的摄像头只能拍到车头，车尾被立柱完全挡住。监控在 22:41 出现过一次持续三秒的雪花；恢复后，B2 立柱后多了一个穿灰大衣的男人。他抬头看了一眼摄像头，脸被反光吞掉，左手腕有一圈旧疤。他没有靠近那辆车，也没有出现在任何出入记录里。系统比对结果：无档案。',
      minExplode: 0,
      requires: [],
    },
    {
      id: 'c_wechat',
      partId: 'ENV',
      actionLabel: '检查死者手机里的微信',
      kind: 'inspect',
      category: '调查记录',
      title: '22:52 约见：“到车里说”',
      content:
        '死者手机里，韩松 22:52 发来微信：“到车里说，合同我带着。”',
      minExplode: 0,
      requires: [],
    },
    {
      id: 'c_ledger',
      partId: 'ENV',
      actionLabel: '翻查维修店账本',
      kind: 'inspect',
      category: '调查记录',
      title: '被挪用的 38 万',
      content:
        '店铺账本与转账记录显示：韩松挪用营业款 38 万元；程远三天前发消息要求“三天内补上，否则报警”。',
      minExplode: 0,
      requires: [],
    },
    {
      id: 'c_workorder',
      partId: 'ENV',
      actionLabel: '调取店铺维修工单',
      kind: 'inspect',
      category: '调查记录',
      title: '韩松签字的同款车尾门工单',
      content:
        '两周前的一张工单：同款车型“后排座椅放倒机构 + 尾门应急拉手”检修，签字人为韩松。',
      minExplode: 0,
      requires: [],
    },
    {
      id: 'x_link_01',
      partId: 'ENV',
      actionLabel: '比对跨案签字笔迹',
      kind: 'inspect',
      category: '调查记录',
      title: '跨案比对：同一支笔写下的“合格”',
      content:
        '把本案尾门维修工单的签字，与另一宗卷宗（德胜里 1 号电梯维保日志）里的签收字迹并排比对：收笔的顿挫与数字写法完全一致。两处互不相干的现场，却有同一只手在纸面上写下“合格”。这只手属于谁，得去那宗卷宗里找。',
      minExplode: 0,
      requires: [],
      crossCaseId: 'case-02',
      requiresCase: 'case-02',
    },
  ],
  nodes: [
    {
      id: 'node_room',
      title: '密室如何形成',
      prompt: '四门落锁、车窗闭合，凶手却不在车内。他是怎么离开的？',
      kind: 'choice',
      slots: [
        {
          id: 'exit',
          label: '离开路径',
          options: ['尾门（后备箱）', '左后车门', '前风挡', '车顶天窗'],
          answer: ['尾门（后备箱）'],
        },
        {
          id: 'setup',
          label: '前置动作',
          options: [
            '放倒后排靠背，从座舱钻入后备箱',
            '拆下尾门玻璃后翻出',
            '藏进后备箱内衬后被抬走',
            '把钥匙从车窗缝隙丢回车内',
          ],
          answer: ['放倒后排靠背，从座舱钻入后备箱'],
        },
        {
          id: 'lock',
          label: '锁止方式',
          options: [
            '车内中控锁锁止四门',
            '遥控钥匙锁止四门',
            '车辆自动落锁',
            '四门并未真正锁止',
          ],
          answer: ['车内中控锁锁止四门'],
        },
      ],
      orderItems: [],
      answerOrder: [],
      evidenceGroups: [
        ['c_seatback'],
        ['c_handle', 'c_striker', 'c_exp'],
        ['c_bcm'],
        ['c_locked'],
      ],
      maxEvidence: 5,
      hints: [
        '“所有门窗都锁着”只是结论。先确认：除了四扇车门，这辆车还有哪个出口？',
        '拆开后行李舱侧内衬，检查那根带荧光条的拉环；把拆解推到 50% 以上，再放倒后排靠背看看卡扣。',
        '后排靠背可以放倒：凶手从座舱钻入后备箱，从内侧拉动机械应急拉手离开，尾门随后自动落锁。',
      ],
      wrongFeedback: '这个路径无法同时解释四门锁止与尾门锁扣的受力方向。',
    },
    {
      id: 'node_death',
      title: '死亡真相',
      prompt: '手边就是胰岛素笔，现场看起来像自杀。死者究竟是怎么死的？',
      kind: 'choice',
      slots: [
        {
          id: 'cause',
          label: '直接死因',
          options: [
            '外源性胰岛素过量',
            '一氧化碳中毒',
            '氰化物中毒',
            '急性心肌梗死',
          ],
          answer: ['外源性胰岛素过量'],
        },
        {
          id: 'manner',
          label: '给药方式',
          options: ['他人注射', '死者自行注射', '口服', '意外接触'],
          answer: ['他人注射'],
        },
      ],
      orderItems: [],
      answerOrder: [],
      evidenceGroups: [
        ['c_autopsy'],
        ['c_occupancy', 'c_bluetooth', 'c_cup', 'c_seatpos'],
      ],
      maxEvidence: 5,
      hints: [
        '尸检报告里有死亡时间与死因；注意注射点落在左臂后侧。',
        '一个人能用右手把针扎到自己左臂后侧吗？再想想：现场为什么同时留下了“另一个人的痕迹”。',
      ],
      wrongFeedback: '尸检所见无法支持这个结论。',
    },
    {
      id: 'node_second',
      title: '案发时的第二个人',
      prompt: '22:58 到 23:04，车内并不只有程远。坐在副驾的人是谁？',
      kind: 'choice',
      slots: [
        {
          id: 'who',
          label: '副驾上的人',
          options: ['韩松', '林蔓', '小周', '没有人'],
          answer: ['韩松'],
        },
      ],
      orderItems: [],
      answerOrder: [],
      evidenceGroups: [
        ['c_occupancy'],
        ['c_bluetooth', 'c_surveillance', 'c_seatpos', 'c_cup'],
      ],
      maxEvidence: 5,
      hints: [
        '副驾座椅记录了 22:58–23:04 有人乘坐。谁在那时进了车库？',
        '车机蓝牙在 22:56 自动连接了一个已配对设备；电梯厅监控也拍到了同一个人进出 B2。',
      ],
      wrongFeedback: '案发时间段的记录并不同时指向这个人。',
    },
    {
      id: 'node_killer',
      title: '真凶与动机',
      prompt: '谁有动机、有机会，并且熟悉这条“离开的路”？',
      kind: 'choice',
      slots: [
        {
          id: 'killer',
          label: '凶手',
          options: ['韩松', '林蔓', '小周', '程远本人'],
          answer: ['韩松'],
        },
        {
          id: 'motive',
          label: '作案动机',
          options: [
            '挪用营业款将被报警',
            '离婚财产纠纷',
            '被开除后报复',
            '购车合同纠纷',
          ],
          answer: ['挪用营业款将被报警'],
        },
      ],
      orderItems: [],
      answerOrder: [],
      evidenceGroups: [
        ['c_ledger', 'c_wechat'],
        ['c_workorder', 'c_bluetooth', 'c_cup'],
      ],
      maxEvidence: 5,
      hints: [
        '账本和微信能说明谁有杀人的动机。',
        '熟悉“后排可放倒、尾门有应急拉手”这条路线的人，修过同款车——工单上签的是谁？',
      ],
      wrongFeedback: '动机与现场证据还没有形成闭环。',
    },
    {
      id: 'node_timeline',
      title: '案发时间线',
      prompt: '把当晚发生的六件事按先后顺序排好。',
      kind: 'order',
      slots: [],
      orderItems: [
        { id: 't_lock', label: '中控锁止四门，程远被移到后排' },
        { id: 't_leave', label: '韩松离开 B2 车库' },
        { id: 't_ride', label: '韩松坐进副驾' },
        { id: 't_exit', label: '尾门紧急开启，韩松离开' },
        { id: 't_meet', label: '韩松微信约程远到车里' },
        { id: 't_inject', label: '程远被注射过量胰岛素' },
      ],
      answerOrder: [
        't_meet',
        't_ride',
        't_inject',
        't_lock',
        't_exit',
        't_leave',
      ],
      evidenceGroups: [['c_bcm'], ['c_surveillance', 'c_wechat']],
      maxEvidence: 5,
      hints: [
        '把手机、监控、车身控制器三份时间记录放在同一条时间轴上。',
        '锁车发生在注射之后；尾门归档时间只比锁车晚两分钟，之后韩松才在 23:15 离开车库。',
      ],
      wrongFeedback: '时间顺序与已知时间记录不符。',
    },
  ],
  truth: {
    summary:
      '韩松挪用营业款被程远发现。12 月 19 日夜，他以“看合同”为由把程远约到地下车库，坐进副驾，趁其不备注射过量胰岛素。随后按下中控锁锁止四门，将程远移到后排，放倒后排右侧靠背钻进后备箱，从内侧拉动机械应急拉手打开尾门离开。尾门随后自动落锁，钥匙留在车内——现场因此看起来像一间从里面反锁的密室。归档后，局里在卷宗末页补了一行小字：程远，前外勤特工 K-17，死前试图把一张存储卡送出地面，卡已回收。那个无档的灰大衣男人在 22:41 站在立柱后，比韩松早到十五分钟。他没有碰过车，只在立柱背面留下一个没封口的圆。',
    timeline: [
      {
        time: '22:52',
        title: '约见',
        text: '韩松发微信让程远到车里谈合同。',
      },
      {
        time: '22:56',
        title: '进入车库',
        text: '韩松进入 B2 车库，车机蓝牙自动连接他的手机。',
      },
      {
        time: '22:58',
        title: '副驾入座',
        text: '副驾占位传感器触发，座椅靠背停在 105°。',
      },
      {
        time: '23:00',
        title: '注射',
        text: '韩松从副驾一侧，向程远左臂后侧注射过量胰岛素。',
      },
      {
        time: '23:10',
        title: '锁车与搬运',
        text: '中控锁止四门，程远被移到后排左侧。',
      },
      {
        time: '23:12',
        title: '尾门离开',
        text: '韩松放倒后排右侧靠背钻入后备箱，拉动应急拉手打开尾门离开；尾门在 23:12:39 自动落锁。',
      },
      {
        time: '23:15',
        title: '离开车库',
        text: '韩松从电梯厅离开 B2。',
      },
      {
        time: '归档后',
        title: '卷宗之外的人',
        text: '监控补帧里，22:41 一个没有档案的男人站在 B2 立柱后。他没有碰车，只在立柱背面留下一个没封口的圆；左手腕有一圈旧疤。',
      },
    ],
    replay: [
      {
        partId: 'SEATR',
        explode: 0.5,
        text: '22:58 韩松坐进副驾：副驾占位与安全带记录同时触发。',
      },
      {
        partId: 'DASH',
        explode: 0.68,
        text: '23:10 车内中控锁止四门；韩松将已经昏迷的程远移到后排左侧。',
      },
      {
        partId: 'SEATB',
        explode: 0.7,
        text: '他放倒后排右侧靠背，从座舱钻入后备箱。',
      },
      {
        partId: 'HATCH',
        explode: 1,
        text: '23:12 从后备箱内侧拉动机械应急拉手，尾门打开。韩松离开后，尾门在 23:12:39 自动落锁。',
      },
    ],
  },
  thread: {
    triggerClueId: 'c_surveillance',
    traceTitle: '无档访客 · B2 立柱后的空白',
    trace:
      '22:41，车库监控短暂雪花。灰大衣男人站在立柱后十一分钟，没有碰车，只在柱背刻下一个没封口的圆。系统查无此人。',
    memoryTitle: '残片 01 · 被擦掉的铅笔字',
    memory:
      '结案后，你在自己的卷宗末页摸到一行被橡皮擦过的铅笔字：“如果这次也失败，就把 0 号档案留在第一间房里。”你确定那不是你的字迹——可你握笔的手在发抖。',
  },
};

export const CASE_DEFS: CaseDef[] = [
  caseOne,
  case02,
  case03,
  case04,
  case05,
  case06,
];

validateCaseDefs(CASE_DEFS);

export const CASE_SUMMARIES: GameCaseSummary[] = CASE_DEFS.map((def) => ({
  id: def.id,
  index: def.index,
  title: def.meta.title,
  subtitle: def.meta.subtitle,
  location: def.meta.location,
  time: def.meta.time,
  summary: def.summary,
  difficulty: def.difficulty,
  durationHint: def.durationHint,
  available: true,
  solved: false,
  rating: null,
  foundClues: 0,
}));

export function getCaseDef(caseId: string): CaseDef | null {
  return CASE_DEFS.find((c) => c.id === caseId) ?? null;
}

export function getPartName(def: CaseDef, partId: string): string {
  if (partId === 'ENV') return ENV_PART_NAME;
  return def.parts.find((p) => p.id === partId)?.name ?? partId;
}
