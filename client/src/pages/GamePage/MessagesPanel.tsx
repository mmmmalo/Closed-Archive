import React from 'react';
import { Inbox } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@client/src/components/ui/dialog';
import { buildCommMessages } from './messages-data';
import type { CommMessage } from './messages-data';
import './archive.css';

interface MessagesPanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  solvedCaseIds: string[];
  traceCount: number;
  memoryCount: number;
  finalUnlocked: boolean;
  sixthSolved: boolean;
  extra?: CommMessage[];
}

const MessagesPanel: React.FC<MessagesPanelProps> = ({
  open,
  onOpenChange,
  solvedCaseIds,
  traceCount,
  memoryCount,
  finalUnlocked,
  sixthSolved,
  extra,
}) => {
  const messages: CommMessage[] = [
    ...buildCommMessages({
      solvedCaseIds,
      traceCount,
      memoryCount,
      finalUnlocked,
      sixthSolved,
    }),
    ...(extra ?? []),
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sc-portal sc-dialog sc-msg-dialog">
        <DialogHeader>
          <span className="sc-kicker">INTERNAL COMMS</span>
          <DialogTitle>上级通讯</DialogTitle>
          <DialogDescription>
            邝明 / 系统 · 按侦办进度推送 · 仅限授权阅读
          </DialogDescription>
        </DialogHeader>
        <ul className="sc-msg-list">
          {messages.map((message: CommMessage) => (
            <li
              key={message.id}
              className={`sc-msg sc-msg--${message.sender === '系统' ? 'sys' : 'handler'}`}
            >
              <div className="sc-msg-head">
                <span className="sc-msg-sender">{message.sender}</span>
                <span className="sc-msg-tag">{message.tag}</span>
              </div>
              <p className="sc-msg-body">{message.body}</p>
            </li>
          ))}
        </ul>
        <p className="sc-msg-foot">
          <Inbox size={13} aria-hidden="true" />
          {`共 ${messages.length} 条 · 结案与暗线推进后追加`}
        </p>
      </DialogContent>
    </Dialog>
  );
};

export default MessagesPanel;
