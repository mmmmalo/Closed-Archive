import { axiosForBackend } from '@lark-apaas/client-toolkit/utils/getAxiosForBackend';
import type {
  GameAchievementsOverview,
  GameCaseState,
  GameCaseSummary,
  GameDeduceRequest,
  GameDeduceResponse,
  GameEndingChoice,
  GameEndingChoiceRequest,
  GameHintRequest,
  GameInspectRequest,
  GameInspectResponse,
  GameThreadOverview,
} from '@shared/api.interface';
import { getGameSessionId } from '@client/src/pages/GamePage/session';

interface ForbiddenBody {
  error?: {
    message?: string;
  };
}

async function unwrap<T>(
  promise: Promise<{ status: number; data: T }>,
): Promise<T> {
  const response = await promise;
  if (response.status === 403) {
    const body: unknown = response.data;
    const message =
      typeof body === 'object' && body !== null
        ? (body as ForbiddenBody).error?.message
        : undefined;
    throw new Error(message ?? '当前请求被拒绝，请刷新页面后重试');
  }
  return response.data;
}

function sessionConfig(): { headers: Record<string, string> } {
  return { headers: { 'X-Case-Session': getGameSessionId() } };
}

function casePath(caseId: string, suffix: string): string {
  return `/api/game/case/${encodeURIComponent(caseId)}/${suffix}`;
}

const OFFLINE = import.meta.env.VITE_OFFLINE === '1';

export async function fetchGameCases(): Promise<GameCaseSummary[]> {
  if (OFFLINE) {
    const local = await import('@client/src/offline/local-game');
    return local.listCases();
  }
  return unwrap(
    axiosForBackend.get<GameCaseSummary[]>(
      '/api/game/cases',
      sessionConfig(),
    ),
  );
}

export async function fetchGameThread(): Promise<GameThreadOverview> {
  if (OFFLINE) {
    const local = await import('@client/src/offline/local-game');
    return local.getThread();
  }
  return unwrap(
    axiosForBackend.get<GameThreadOverview>(
      '/api/game/thread',
      sessionConfig(),
    ),
  );
}

export async function fetchGameAchievements(): Promise<GameAchievementsOverview> {
  if (OFFLINE) {
    const local = await import('@client/src/offline/local-game');
    return local.getAchievements();
  }
  return unwrap(
    axiosForBackend.get<GameAchievementsOverview>(
      '/api/game/achievements',
      sessionConfig(),
    ),
  );
}

export async function fetchGameCase(caseId: string): Promise<GameCaseState> {
  if (OFFLINE) {
    const local = await import('@client/src/offline/local-game');
    return local.getCase(caseId);
  }
  return unwrap(
    axiosForBackend.get<GameCaseState>(
      `/api/game/case/${encodeURIComponent(caseId)}`,
      sessionConfig(),
    ),
  );
}

export async function inspectGameCase(
  caseId: string,
  body: GameInspectRequest,
): Promise<GameInspectResponse> {
  if (OFFLINE) {
    const local = await import('@client/src/offline/local-game');
    return local.inspect(caseId, body);
  }
  return unwrap(
    axiosForBackend.post<GameInspectResponse>(
      casePath(caseId, 'inspect'),
      body,
      sessionConfig(),
    ),
  );
}

export async function deduceGameCase(
  caseId: string,
  body: GameDeduceRequest,
): Promise<GameDeduceResponse> {
  if (OFFLINE) {
    const local = await import('@client/src/offline/local-game');
    return local.deduce(caseId, body);
  }
  return unwrap(
    axiosForBackend.post<GameDeduceResponse>(
      casePath(caseId, 'deduce'),
      body,
      sessionConfig(),
    ),
  );
}

export async function hintGameCase(
  caseId: string,
  body: GameHintRequest,
): Promise<GameCaseState> {
  if (OFFLINE) {
    const local = await import('@client/src/offline/local-game');
    return local.hint(caseId, body);
  }
  return unwrap(
    axiosForBackend.post<GameCaseState>(
      casePath(caseId, 'hint'),
      body,
      sessionConfig(),
    ),
  );
}

export async function submitEndingChoice(
  choice: GameEndingChoice,
): Promise<GameThreadOverview> {
  if (OFFLINE) {
    const local = await import('@client/src/offline/local-game');
    return local.setEndingChoice(choice);
  }
  const body: GameEndingChoiceRequest = { choice };
  return unwrap(
    axiosForBackend.post<GameThreadOverview>(
      '/api/game/ending-choice',
      body,
      sessionConfig(),
    ),
  );
}

export async function resetGameCase(caseId: string): Promise<GameCaseState> {
  if (OFFLINE) {
    const local = await import('@client/src/offline/local-game');
    return local.reset(caseId);
  }
  return unwrap(
    axiosForBackend.post<GameCaseState>(
      casePath(caseId, 'reset'),
      {},
      sessionConfig(),
    ),
  );
}
