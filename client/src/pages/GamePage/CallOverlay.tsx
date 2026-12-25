import React from 'react';
import { Phone, PhoneOff, Radio } from 'lucide-react';
import { Button } from '@client/src/components/ui/button';
import type { CallChoice, CallScript } from './calls-data';
import type { CallPhase } from './useIncomingCalls';

interface CallOverlayProps {
  script: CallScript | null;
  phase: CallPhase;
  lineIdx: number;
  responseLines: string[];
  onAnswer: () => void;
  onDecline: () => void;
  onNext: () => void;
  onChoose: (choice: CallChoice) => void;
  onHangup: () => void;
}

const CallOverlay: React.FC<CallOverlayProps> = ({
  script,
  phase,
  lineIdx,
  responseLines,
  onAnswer,
  onDecline,
  onNext,
  onChoose,
  onHangup,
}) => {
  if (!script || phase === 'idle') return null;

  if (phase === 'ringing') {
    return (
      <div className="sc-call-ring" role="alert" aria-label={`来电：${script.from}`}>
        <span className="sc-call-ring-icon">
          <Radio />
        </span>
        <span className="sc-call-ring-body">
          <strong> incoming call · {script.from}</strong>
          <span>{script.role}</span>
        </span>
        <span className="sc-call-ring-actions">
          <Button size="sm" onClick={onAnswer} aria-label="接听来电">
            <Phone /> 接听
          </Button>
          <Button size="sm" variant="outline" onClick={onDecline} aria-label="挂断来电">
            <PhoneOff />
          </Button>
        </span>
      </div>
    );
  }

  const shown = script.lines.slice(0, lineIdx + 1);
  const atChoices = lineIdx >= script.lines.length - 1;

  return (
    <div className="sc-call-live" role="dialog" aria-label={`通话中：${script.from}`}>
      <header className="sc-call-head">
        <span className="sc-kicker">LIVE LINE · {script.priority === 'urgent' ? 'URGENT' : 'ROUTINE'}</span>
        <strong>{script.from}</strong>
        <span className="sc-call-role">{script.role}</span>
      </header>
      <div className="sc-call-lines">
        {shown.map((line, i) => (
          <p key={i} className="sc-call-line">
            {line}
          </p>
        ))}
        {phase === 'ended'
          ? responseLines.map((line, i) => (
              <p key={`r-${i}`} className="sc-call-line is-response">
                {line}
              </p>
            ))
          : null}
      </div>
      {phase === 'live' && !atChoices ? (
        <Button size="sm" variant="outline" onClick={onNext}>
          继续 ▸
        </Button>
      ) : null}
      {phase === 'live' && atChoices ? (
        <div className="sc-call-choices">
          {script.choices.map((choice) => (
            <Button
              key={choice.label}
              size="sm"
              variant="outline"
              onClick={() => onChoose(choice)}
            >
              {choice.label}
            </Button>
          ))}
        </div>
      ) : null}
      {phase === 'ended' ? (
        <Button size="sm" onClick={onHangup} aria-label="挂断通话">
          <PhoneOff /> 挂断
        </Button>
      ) : null}
    </div>
  );
};

export default CallOverlay;
