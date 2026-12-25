import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { axiosForBackend } from '@lark-apaas/client-toolkit/utils/getAxiosForBackend';
import type {
  GameAchievementsOverview,
  GameCaseState,
  GameDeduceRequest,
  GameDeduceResponse,
  GameEndingChoice,
  GameHintRequest,
  GameInspectRequest,
  GameInspectResponse,
  GameRetrievalResult,
  GameThreadOverview,
} from '@shared/api.interface';
import { getGameSessionId } from '@client/src/pages/GamePage/session';
import {
  deduceGameCase,
  fetchGameAchievements,
  fetchGameCase,
  fetchGameCases,
  fetchGameThread,
  hintGameCase,
  inspectGameCase,
  resetGameCase,
  submitEndingChoice,
} from '@client/src/api/game';

export function useGameCases() {
  return useQuery({
    queryKey: ['game-cases'],
    queryFn: fetchGameCases,
  });
}

export function useGameThread() {
  return useQuery({
    queryKey: ['game-thread'],
    queryFn: fetchGameThread,
  });
}

export function useAchievements() {
  return useQuery<GameAchievementsOverview>({
    queryKey: ['game-achievements'],
    queryFn: fetchGameAchievements,
  });
}

export function useGameCase(caseId: string | null) {
  return useQuery({
    queryKey: ['game-case', caseId],
    enabled: caseId !== null,
    queryFn: () => {
      if (!caseId) throw new Error('缺少案件编号');
      return fetchGameCase(caseId);
    },
  });
}

export function useInspectGame() {
  const queryClient = useQueryClient();
  return useMutation<
    GameInspectResponse,
    unknown,
    { caseId: string; body: GameInspectRequest }
  >({
    mutationFn: ({ caseId, body }) => inspectGameCase(caseId, body),
    retry: false,
    onSuccess: (res, vars) => {
      queryClient.setQueryData<GameCaseState>(
        ['game-case', vars.caseId],
        res.state,
      );
      void queryClient.invalidateQueries({ queryKey: ['game-cases'] });
      void queryClient.invalidateQueries({ queryKey: ['game-thread'] });
      void queryClient.invalidateQueries({ queryKey: ['game-achievements'] });
    },
  });
}

export function useDeduceGame() {
  const queryClient = useQueryClient();
  return useMutation<
    GameDeduceResponse,
    unknown,
    { caseId: string; body: GameDeduceRequest }
  >({
    mutationFn: ({ caseId, body }) => deduceGameCase(caseId, body),
    retry: false,
    onSuccess: (res, vars) => {
      queryClient.setQueryData<GameCaseState>(
        ['game-case', vars.caseId],
        res.state,
      );
      if (res.solvedNow) {
        void queryClient.invalidateQueries({ queryKey: ['game-cases'] });
        void queryClient.invalidateQueries({ queryKey: ['game-thread'] });
      }
      void queryClient.invalidateQueries({ queryKey: ['game-achievements'] });
    },
  });
}

export function useHintGame() {
  const queryClient = useQueryClient();
  return useMutation<
    GameCaseState,
    unknown,
    { caseId: string; body: GameHintRequest }
  >({
    mutationFn: ({ caseId, body }) => hintGameCase(caseId, body),
    retry: false,
    onSuccess: (state, vars) => {
      const current = queryClient.getQueryData<GameCaseState>([
        'game-case',
        vars.caseId,
      ]);
      if (!current) {
        queryClient.setQueryData<GameCaseState>(
          ['game-case', vars.caseId],
          state,
        );
        return;
      }
      const hintNode = state.nodes.find((n) => n.id === vars.body.nodeId);
      const nextNodes = current.nodes.map((node) => {
        if (node.id !== vars.body.nodeId || !hintNode) return node;
        return { ...node, hintsRevealed: hintNode.hintsRevealed };
      });
      queryClient.setQueryData<GameCaseState>(['game-case', vars.caseId], {
        ...current,
        nodes: nextNodes,
        progress: state.progress,
      });
    },
  });
}

const OFFLINE = import.meta.env.VITE_OFFLINE === '1';

async function postRetrieval(query: string): Promise<GameRetrievalResult> {
  if (OFFLINE) {
    const local = await import('@client/src/offline/local-game');
    return local.retrieval(query);
  }
  const response = await axiosForBackend.post<GameRetrievalResult>(
    '/api/game/retrieval',
    { query },
    { headers: { 'X-Case-Session': getGameSessionId() } },
  );
  if (response.status === 403) {
    throw new Error('当前请求被拒绝，请刷新页面后重试');
  }
  return response.data;
}

export function useRetrieval() {
  const queryClient = useQueryClient();
  return useMutation<GameRetrievalResult, unknown, { query: string }>({
    mutationFn: ({ query }) => postRetrieval(query),
    retry: false,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['game-thread'] });
    },
  });
}

export function useEndingChoice() {
  const queryClient = useQueryClient();
  return useMutation<GameThreadOverview, unknown, GameEndingChoice>({
    mutationFn: (choice) => submitEndingChoice(choice),
    retry: false,
    onSuccess: (overview) => {
      queryClient.setQueryData<GameThreadOverview>(
        ['game-thread'],
        overview,
      );
      void queryClient.invalidateQueries({ queryKey: ['game-thread'] });
    },
  });
}

export function useResetGame() {
  const queryClient = useQueryClient();
  return useMutation<GameCaseState, unknown, { caseId: string }>({
    mutationFn: ({ caseId }) => resetGameCase(caseId),
    retry: false,
    onSuccess: (state, vars) => {
      queryClient.setQueryData<GameCaseState>(
        ['game-case', vars.caseId],
        state,
      );
      void queryClient.invalidateQueries({ queryKey: ['game-cases'] });
      void queryClient.invalidateQueries({ queryKey: ['game-thread'] });
      void queryClient.invalidateQueries({ queryKey: ['game-achievements'] });
    },
  });
}
