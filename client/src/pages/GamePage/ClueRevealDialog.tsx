import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@client/src/components/ui/dialog';
import { Button } from '@client/src/components/ui/button';
import type { GameCaseSummary, GameClue } from '@shared/api.interface';
import { getCrossCaseLabel } from './cross-case';

interface ClueRevealDialogProps {
  clue: GameClue | null;
  open: boolean;
  caseSummaries?: GameCaseSummary[];
  onOpenChange: (open: boolean) => void;
}

const ClueRevealDialog: React.FC<ClueRevealDialogProps> = ({
  clue,
  open,
  caseSummaries,
  onOpenChange,
}) => {
  if (!clue) return null;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sc-portal sc-dialog sc-clue-dialog">
        <DialogHeader>
          <span className="sc-kicker">
            {clue.category === '结构实验' ? '结构实验完成' : '发现线索'}
          </span>
          <DialogTitle>{clue.title}</DialogTitle>
          <DialogDescription>
            {clue.source} · {clue.category}
          </DialogDescription>
        </DialogHeader>
        {clue.crossCaseId ? (
          <p className="sc-cross-badge">
            {getCrossCaseLabel(clue.crossCaseId, caseSummaries)}
            <span>跨案纠缠</span>
          </p>
        ) : null}
        <p className="sc-dialog-copy">{clue.content}</p>
        <p className="sc-dialog-note">
          {clue.crossCaseId
            ? '已记入线索本。这条线索与另一宗卷宗相互纠缠，留意它在推理板上的用处。'
            : '已记入线索本。之后可以在推理板把它挂到对应结论下面。'}
        </p>
        <DialogFooter>
          <Button type="button" onClick={() => onOpenChange(false)}>
            记入线索本
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ClueRevealDialog;
