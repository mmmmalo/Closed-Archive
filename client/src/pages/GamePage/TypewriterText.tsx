import React, { useEffect, useState } from 'react';

interface TypewriterTextProps {
  text: string;
  className?: string;
  charsPerTick?: number;
}

const TypewriterText: React.FC<TypewriterTextProps> = ({
  text,
  className,
  charsPerTick = 2,
}) => {
  const [count, setCount] = useState<number>(0);

  useEffect(() => {
    setCount(0);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setCount(text.length);
      return;
    }
    const timer = window.setInterval(() => {
      setCount((value) => {
        const next = value + charsPerTick;
        if (next >= text.length) {
          window.clearInterval(timer);
          return text.length;
        }
        return next;
      });
    }, 24);
    return () => window.clearInterval(timer);
  }, [text, charsPerTick]);

  const done = count >= text.length;
  return (
    <p className={className} aria-label={text}>
      <span aria-hidden="true">{text.slice(0, count)}</span>
      {done ? null : (
        <span className="sc-type-cursor" aria-hidden="true" />
      )}
    </p>
  );
};

export default TypewriterText;
