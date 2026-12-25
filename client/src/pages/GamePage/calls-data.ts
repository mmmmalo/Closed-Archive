export interface CallChoice {
  label: string;
  kind: 'intel' | 'warn' | 'flavor';
  response: string[];
}

export interface CallScript {
  id: string;
  from: string;
  role: string;
  priority: 'routine' | 'urgent';
  lines: string[];
  choices: CallChoice[];
}

export interface CallMilestone {
  solvedCount: number;
  traceCount: number;
  finalUnlocked: boolean;
  sixthSolved: boolean;
}

export function buildIncomingCalls(m: CallMilestone): CallScript[] {
  const calls: CallScript[] = [
    {
      id: 'call-intake',
      from: '邝明',
      role: '上级 · 档案室主管',
      priority: 'routine',
      lines: [
        '0-7，线路已接通。我是邝明。',
        '记住：你只负责接线、取证、归档。不要问档案室以外的事。',
        '有异常立刻上报。完毕。',
      ],
      choices: [
        {
          label: '明白，只接线取证。',
          kind: 'flavor',
          response: ['很好。保持这个分寸。', '线路保持畅通。'],
        },
        {
          label: '如果档案本身有问题呢？',
          kind: 'warn',
          response: ['……0-7，这个问题越界了。', '本次通话已记录。不要再说第二次。'],
        },
      ],
    },
  ];
  if (m.solvedCount >= 1) {
    calls.push({
      id: 'call-informant',
      from: '未知线人',
      role: '未登记号码',
      priority: 'urgent',
      lines: [
        '（杂音）……0-7？你还记得我吗？',
        '别相信归档结论。每宗案子的结论都是他们写好的。',
        '去查「无档访客」。快，在他们发现这通电话之前——',
      ],
      choices: [
        {
          label: '你是谁？',
          kind: 'intel',
          response: ['（断线）……', '信号中断。号码无法回拨。'],
        },
        {
          label: '上报这通越界来电。',
          kind: 'warn',
          response: ['（冷笑）你果然还是选择了上报。', '也好。忘记这通电话。'],
        },
      ],
    });
  }
  if (m.traceCount >= 2) {
    calls.push({
      id: 'call-system',
      from: 'FEI 系统',
      role: '自动监察',
      priority: 'urgent',
      lines: [
        '监察提示：操作员 0-7 检索越界次数上升。',
        '密封层访问权限：拒绝。',
        '建议：停止追查无档访客，否则启动记忆复核。',
      ],
      choices: [
        {
          label: '申请密封层权限。',
          kind: 'warn',
          response: ['权限不足。', '本次申请已记入档案。'],
        },
        {
          label: '继续追查。',
          kind: 'intel',
          response: ['……警告无效。', '操作员自主性异常。标记观察。'],
        },
      ],
    });
  }
  if (m.finalUnlocked) {
    calls.push({
      id: 'call-self',
      from: '0-7（旧）',
      role: '本机回环',
      priority: 'urgent',
      lines: [
        '这通电话来自你自己。',
        '第六案不是新案子。是你上一次坐过的那把椅子。',
        '打开它。然后你会明白，为什么每次都是「新员工」。',
      ],
      choices: [
        {
          label: '打开第六案。',
          kind: 'intel',
          response: ['线路闭环。', '屏幕前的人，一直是你。'],
        },
        {
          label: '挂断。',
          kind: 'flavor',
          response: ['（忙音）', '你挂不掉自己。'],
        },
      ],
    });
  }
  return calls;
}
