const STORAGE_KEY = 'sealed_case_session_id';
const VALID_ID = /^[A-Za-z0-9_-]{16,64}$/;

let memoId: string | null = null;

function createSessionId(): string {
  try {
    if (
      typeof crypto !== 'undefined' &&
      typeof crypto.randomUUID === 'function'
    ) {
      return `g_${crypto.randomUUID()}`;
    }
  } catch {
    // 继续走随机字符串兜底
  }
  const random = Math.random().toString(36).slice(2);
  const time = Date.now().toString(36);
  return `g_${time}${random}0000000000`.slice(0, 40);
}

export function getGameSessionId(): string {
  if (memoId) return memoId;
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored && VALID_ID.test(stored)) {
      memoId = stored;
      return stored;
    }
    const fresh = createSessionId();
    window.localStorage.setItem(STORAGE_KEY, fresh);
    memoId = fresh;
    return fresh;
  } catch {
    memoId = createSessionId();
    return memoId;
  }
}
