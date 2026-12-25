export interface CommMessage {
  id: string;
  sender: '邝明' | '系统';
  tag: string;
  body: string;
}

export interface CommInput {
  solvedCaseIds: string[];
  traceCount: number;
  memoryCount: number;
  finalUnlocked: boolean;
  sixthSolved: boolean;
}

const CASE_NOTES: Record<string, string> = {
  'case-01': '上锁的车厢归档了。尾门从内侧开过——记住，密封空间从不真正密封，只是没人愿意承认有第二条路。',
  'case-02': '十四层的空轿厢归档了。检修模式能绕过厅门联锁，这点写进你的笔记。别在报告里提「谁教你的」。',
  'case-03': '零下十八度归档了。冰会化，记录不会。传递窗的尺寸你量过了吧？很好。',
  'case-04': '雪地里的房车归档了。雪覆盖脚印，也覆盖别的东西。进气口的雪块是方形的——人工切的。',
  'case-05': '悬在空中的包厢归档了。地沟检修口能容一个人。探伤记录是伪造的，和你之前见过的那份笔迹一致。',
};

export function buildCommMessages(input: CommInput): CommMessage[] {
  const messages: CommMessage[] = [
    {
      id: 'comm-onboard',
      sender: '邝明',
      tag: '入职',
      body: '0-7，欢迎回到档案室。记忆清除是例行程序，不要追问清除前的自己。工牌口令就是你的编号，含连字符。开始干活。',
    },
    {
      id: 'comm-rule',
      sender: '系统',
      tag: '规程',
      body: 'FEI 规程：密封空间命案按「拆解—勘验—推理—结案」流转。误判与提示只影响评级，不阻断结案。全部线索均可在现场取得。',
    },
  ];
  for (const id of ['case-01', 'case-02', 'case-03', 'case-04', 'case-05']) {
    if (input.solvedCaseIds.includes(id)) {
      messages.push({
        id: `comm-note-${id}`,
        sender: '邝明',
        tag: '批注',
        body: CASE_NOTES[id],
      });
    }
  }
  if (input.traceCount > 0) {
    messages.push({
      id: 'comm-trace',
      sender: '系统',
      tag: '异常',
      body: `检测到 ${input.traceCount} 条「无档访客」痕迹。该编号不在人事库。按规程上报，不要自行比对笔迹。`,
    });
  }
  if (input.finalUnlocked) {
    messages.push({
      id: 'comm-final',
      sender: '邝明',
      tag: '高权限',
      body: '五枚残片集齐了。0-7，不要越界。卷宗之外的人与事，不在你的权限内。——如果你仍读得到这条，说明清除还没开始。',
    });
  }
  if (input.sixthSolved) {
    messages.push({
      id: 'comm-sixth',
      sender: '系统',
      tag: '闭环',
      body: '第六案归档。屏幕前的人已确认。第 8 次记忆清除准备中。操作员 0-8 就位。本终端即将重置。',
    });
  }
  return messages;
}
