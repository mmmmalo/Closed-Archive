import React from 'react';
import { DoorOpen, Lock, RotateCcw } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@client/src/components/ui/dialog';
import { Button } from '@client/src/components/ui/button';
import {
  GAME_ENDING_CHOICE_LABELS,
  type GameEndingChoice,
  type GameFinalEnding,
} from '@shared/api.interface';
import './archive.css';

interface FinalEndingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ending: GameFinalEnding | null;
  onBack: () => void;
  choiceRequired?: boolean;
  onChoose?: (choice: GameEndingChoice) => void;
}

const FinalEndingDialog: React.FC<FinalEndingDialogProps> = ({
  open,
  onOpenChange,
  ending,
  onBack,
  choiceRequired = false,
  onChoose,
}) => {
  if (!ending) {
    if (!choiceRequired) return null;
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sc-portal sc-dialog sc-ending-dialog sc-ending-choice-dialog">
          <DialogHeader>
            <span className="sc-kicker">SEALED ROOM 0 · FINAL DECISION</span>
            <DialogTitle>最后一间 · 抉择</DialogTitle>
            <DialogDescription>
              这间办公室不会给你第三条路——两个按键，只能按下一次。
            </DialogDescription>
          </DialogHeader>

          <div className="sc-ending-choice-lead">
            <p>
              按下清除键，一切回到闭环：记忆重新清空，你再一次以新人的身份醒来。
            </p>
            <p>
              带证据走出，把 0 号档案与六份卷宗递给外面：FEI 的掩盖会被揭穿，你也回不了头。
            </p>
          </div>

          <div
            className="sc-ending-choice-actions"
            role="group"
            aria-label="终局抉择"
          >
            <Button
              type="button"
              variant="outline"
              className="sc-ending-choice-btn sc-ending-choice-btn--loop"
              aria-label={`选择结局：${GAME_ENDING_CHOICE_LABELS.loop}`}
              onClick={() => onChoose?.('loop')}
            >
              <RotateCcw aria-hidden="true" />
              <span>{GAME_ENDING_CHOICE_LABELS.loop}</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              className="sc-ending-choice-btn sc-ending-choice-btn--escape"
              aria-label={`选择结局：${GAME_ENDING_CHOICE_LABELS.escape}`}
              onClick={() => onChoose?.('escape')}
            >
              <DoorOpen aria-hidden="true" />
              <span>{GAME_ENDING_CHOICE_LABELS.escape}</span>
            </Button>
          </div>

          <p className="sc-ending-choice-note" role="note">
            抉择生效后不可撤销：系统会按你的选择归档最后一间。
          </p>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sc-portal sc-dialog sc-ending-dialog">
        <DialogHeader>
          <span className="sc-kicker">{ending.kicker}</span>
          <DialogTitle>{ending.title}</DialogTitle>
          <DialogDescription>{ending.subtitle}</DialogDescription>
        </DialogHeader>

        <section
          className="ret-clearance"
          role="note"
          aria-label="高权限内容提醒"
        >
          <p className="ret-clearance-line ret-clearance-line--system">
            <Lock size={14} aria-hidden="true" />
            <span>系统：以下为绝密归档 · 访问已记录</span>
          </p>
          <p className="ret-clearance-line ret-clearance-line--superior">
            邝明：看完就忘掉。不要越界。
          </p>
        </section>

        <div className="sc-ending-prose">
          {ending.paragraphs.map((paragraph, index) => (
            <p key={`ending-${index}`}>{paragraph}</p>
          ))}
        </div>

        <section className="sc-ending-records" aria-label="系统记录">
          <span className="sc-kicker">SYSTEM RECORDS</span>
          <dl>
            {ending.records.map((record) => (
              <div key={record.label}>
                <dt>{record.label}</dt>
                <dd>{record.text}</dd>
              </div>
            ))}
          </dl>
        </section>

        <div className="sc-ending-lines">
          {ending.finalLines.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>

        <DialogFooter className="sc-truth-actions">
          <Button type="button" variant="outline" onClick={onBack}>
            返回档案室
          </Button>
          <Button type="button" onClick={() => onOpenChange(false)}>
            留在这一层
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default FinalEndingDialog;
