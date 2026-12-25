import { getApiErrorMessage } from '@client/src/lib/api-error';

export function getGameErrorMessage(error: unknown, fallback: string): string {
  if (typeof error === 'object' && error !== null) {
    const hasResponse = 'response' in error;
    if (!hasResponse && error instanceof Error && error.message.trim()) {
      return error.message;
    }
  }
  return getApiErrorMessage(error, fallback);
}
