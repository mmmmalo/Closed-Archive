import React from 'react';

interface CrossEvidenceMeterProps {
  crossFound: number;
  crossTotal: number;
  exposeReady: boolean;
}

const CrossEvidenceMeter: React.FC<CrossEvidenceMeterProps> = ({
  crossFound,
  crossTotal,
  exposeReady,
}) => {
  const total = Math.max(0, crossTotal);
  const filled = Math.min(Math.max(0, crossFound), total);
  const remaining = Math.max(0, total - crossFound);
  const percent = total > 0 ? Math.round((filled / total) * 100) : 0;
  return (
    <div
      className={`sc-cross-meter ${exposeReady ? 'is-ready' : ''}`}
      role="group"
      aria-label="跨案证据与揭穿准备"
    >
      <div className="sc-cross-meter-head">
        <span className="sc-kicker">CROSS-CASE EVIDENCE</span>
        <span className="sc-cross-meter-count">
          跨案证据 {crossFound}/{crossTotal} · 揭穿准备
        </span>
      </div>
      <div
        className="sc-cross-meter-bar"
        role="progressbar"
        aria-label="跨案证据进度"
        aria-valuemin={0}
        aria-valuemax={Math.max(1, total)}
        aria-valuenow={filled}
      >
        <span
          className="sc-cross-meter-fill"
          style={{ width: `${percent}%` }}
        />
      </div>
      <p className="sc-cross-meter-note" role="status">
        {exposeReady
          ? '证据已足，可揭穿并逃出。'
          : `还有 ${remaining} 条跨案线索未收拢；收拢齐备即可揭穿 FEI 的说法，并从档案室逃出去。`}
      </p>
    </div>
  );
};

export default CrossEvidenceMeter;
