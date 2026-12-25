import React, { useMemo, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@client/src/components/ui/dialog';
import { Camera, Eye } from 'lucide-react';

interface SurveillancePanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  caseTitle: string;
}

interface Feed {
  id: string;
  label: string;
  observation: string;
}

const FEEDS: Feed[] = [
  { id: 'cam-a', label: 'CAM-A · 入口', observation: '入口监控在案发时段有 3 秒雪花。有人动过线路。' },
  { id: 'cam-b', label: 'CAM-B · 主现场', observation: '主现场画面循环播放同一段 12 秒录像。时间戳被覆盖。' },
  { id: 'cam-c', label: 'CAM-C · 通道', observation: '通道红外捕捉到一个热源离开，但门禁没有记录。' },
  { id: 'cam-d', label: 'CAM-D · 顶棚', observation: '顶棚摄像头朝向被微调过 4°，正好避开检修口。' },
];

const SurveillancePanel: React.FC<SurveillancePanelProps> = ({
  open,
  onOpenChange,
  caseTitle,
}) => {
  const [observed, setObserved] = useState<string[]>([]);
  const notes = useMemo(
    () => FEEDS.filter((f) => observed.includes(f.id)),
    [observed],
  );

  const observe = (id: string): void => {
    setObserved((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sc-portal sc-dialog sc-surv-dialog">
        <DialogHeader>
          <span className="sc-kicker">监控墙 · SURVEILLANCE</span>
          <DialogTitle>{caseTitle} · 实时画面</DialogTitle>
          <DialogDescription>
            点击监控画面观察细节。信号受干扰，画面仅供参照。
          </DialogDescription>
        </DialogHeader>
        <div className="sc-surv-grid">
          {FEEDS.map((feed) => (
            <button
              key={feed.id}
              type="button"
              className={`sc-surv-feed ${observed.includes(feed.id) ? 'is-observed' : ''}`}
              onClick={() => observe(feed.id)}
              aria-label={`观察 ${feed.label}`}
            >
              <span className="sc-surv-static" aria-hidden="true" />
              <span className="sc-surv-scan" aria-hidden="true" />
              <span className="sc-surv-label">
                <Camera /> {feed.label}
              </span>
              <span className="sc-surv-rec">● REC</span>
            </button>
          ))}
        </div>
        <div className="sc-surv-notes" role="status" aria-live="polite">
          {notes.length === 0 ? (
            <p className="sc-surv-empty">尚未观察。点击画面提取细节。</p>
          ) : (
            notes.map((n) => (
              <p key={n.id} className="sc-surv-note">
                <Eye /> {n.label}：{n.observation}
              </p>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default SurveillancePanel;
