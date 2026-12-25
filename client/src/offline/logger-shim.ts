interface OfflineLogger {
  debug: (message: unknown, ...args: unknown[]) => void;
  info: (message: unknown, ...args: unknown[]) => void;
  warn: (message: unknown, ...args: unknown[]) => void;
  error: (message: unknown, ...args: unknown[]) => void;
  success: (message: unknown, ...args: unknown[]) => void;
  log: (entry: {
    level: 'debug' | 'info' | 'warn' | 'error' | 'success';
    args: unknown[];
  }) => void;
}

function noop(): void {
  // 离线产物不接平台日志上报，保留空实现以兼容调用点
  return;
}

export const logger: OfflineLogger = {
  debug: noop,
  info: noop,
  warn: noop,
  error: noop,
  success: noop,
  log: noop,
};
