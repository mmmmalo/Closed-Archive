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

interface ResetDialogProps {
  open: boolean;
  pending: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}

const ResetDialog: React.FC<ResetDialogProps> = ({
  open,
  pending,
  onOpenChange,
  onConfirm,
}) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sc-portal sc-dialog sc-reset-dialog">
        <DialogHeader>
          <span className="sc-kicker">重新侦办</span>
          <DialogTitle>重置本案的勘验与推理？</DialogTitle>
          <DialogDescription>
            已记录的线索、推理结论、误判次数、提示与评级都会被清空，并且无法恢复。
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={() => onOpenChange(false)}
          >
            取消
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={pending}
            onClick={onConfirm}
          >
            {pending ? '正在重置…' : '确认重置'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ResetDialog;
