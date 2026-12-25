import React from 'react';
import { BookOpen } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@client/src/components/ui/dialog';
import { Button } from '@client/src/components/ui/button';
import './os.css';

interface OrientationManualProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface ManualSection {
  no: string;
  title: string;
  body: string;
  points: string[];
}

const SECTIONS: ManualSection[] = [
  {
    no: '00',
    title: '你的目标',
    body: '你是抹除记忆后入职 FEI 的探员 0-7。密封层里的每宗密室命案看似彼此独立，可线索会一点点收拢，最后都指向同一个人——你自己。',
    points: [
      '逐案勘验取证，别放过任何一条「不属于现场」的痕迹。',
      '把各卷宗之间相互纠缠的线索拼到一起，看清 FEI 档案里被改写过的那部分。',
      '证据足够时，揭穿 FEI 的说法，并从这间档案室逃出去。',
    ],
  },
  {
    no: '01',
    title: '进入现场',
    body: '你的工位即本终端。打开「案卷档案」，选择一卷在办案件，点「进入现场」即可接入该案的三维密封空间。现场一经接入即开始记录勘验日志。',
    points: [
      '案卷按编号排列，标注难度与在办状态。',
      '进入现场后默认俯瞰全景，可拖动旋转、滚轮推近。',
    ],
  },
  {
    no: '02',
    title: '由外到内拆解',
    body: '密封空间默认处于合拢状态。拖动顶部「拆解」滑杆，外壳先分离，内饰与核心随后逐级显露。拆解深度决定可见勘验点数量。',
    points: [
      '拆解按外壳→内饰→核心顺序错峰分离，勿强行跳级。',
      '拆解越深，越多隐藏勘验点显露；合拢时仅外部可勘验。',
    ],
  },
  {
    no: '03',
    title: '勘验取证',
    body: '现场中发光的标记为勘验点。点击勘验点取证，所得线索自动记入「线索本」。线索本是后续推理的唯一证据来源。',
    points: [
      '线索本支持类别筛选与关键词搜索，便于交叉比对。',
      '部分勘验点需先拆解到指定深度或取得前置线索才会显露。',
    ],
  },
  {
    no: '04',
    title: '推理锁定',
    body: '在「推理台」填写结论槽，并为结论挂上能支撑它的证据组。结论与证据同时成立，该节点才会锁定；节点按顺序解锁，上一节点成立后下一节点才开放。',
    points: [
      '结论错误只记一次误判、影响评级，不会卡关。',
      '结论正确但证据不齐备时返回补证提示，补齐即锁定。',
    ],
  },
  {
    no: '05',
    title: '结案与回放',
    body: '全部节点锁定即结案，按误判与提示次数评定 S/A/B。结案后真相页下发完整作案手法，并可分步三维回放还原现场。',
    points: [
      'S 级要求零误判、零提示；误判与提示只影响评级。',
      '回放按时间线逐步还原，可暂停与回退。',
    ],
  },
  {
    no: '06',
    title: '检索与权限',
    body: '「内部检索」接入本层内置认知检索核心 ORACLE，可用自然语言提问授权档案。权限分级管理，越界查询会被系统记录并上报。',
    points: [
      '成就档案与人物卷宗随归档进度逐步解锁。',
      '受限与绝密条目需相应权限；不要尝试越界检索。',
    ],
  },
];

const OrientationManual: React.FC<OrientationManualProps> = ({
  open,
  onOpenChange,
}) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sc-portal sc-dialog sc-manual-dialog">
        <DialogHeader>
          <span className="sc-kicker">FEI HR // ONBOARDING</span>
          <DialogTitle>
            <BookOpen size={15} aria-hidden="true" /> 新人入职指引
          </DialogTitle>
          <DialogDescription>
            密封层档案终端 · 新入职探员操作规程 · 编号 FEI-HR-0087
          </DialogDescription>
        </DialogHeader>

        <div className="os-manual-meta">
          <span>发文：人事处</span>
          <span>密级：内部</span>
          <span>适用：0-7 及后续入职探员</span>
          <span>版本 v8.7</span>
        </div>

        <div className="os-manual-letter">
          <p>
            欢迎加入密封层档案组。本终端是你唯一的办案工位，所有勘验、推理与归档都在此完成。
            下述规程为入职必读，请在首次独立办案前通读一遍；如有疑问，通过「上级通讯」向我留言。
          </p>
          <p className="os-manual-letter-sign">—— 邝明 · 档案组主管</p>
        </div>

        <div className="os-manual-sections">
          {SECTIONS.map((section) => (
            <section className="os-manual-sec" key={section.no}>
              <div className="os-manual-sec-head">
                <span className="os-manual-sec-no">{section.no}</span>
                <h3 className="os-manual-sec-title">{section.title}</h3>
              </div>
              <p className="os-manual-sec-body">{section.body}</p>
              <ul className="os-manual-points">
                {section.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <DialogFooter className="os-manual-foot">
          <span className="os-manual-stamp">人事处 · 已核发</span>
          <Button type="button" onClick={() => onOpenChange(false)}>
            我已阅读并知悉
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default OrientationManual;
