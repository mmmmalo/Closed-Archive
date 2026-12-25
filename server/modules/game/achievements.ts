import {
  GAME_ACHIEVEMENTS,
  type GameAchievementId,
  type GameAchievementPublic,
  type GameRating,
} from '@shared/api.interface';
import { CASE_DEFS, SIXTH_CASE_ID, THREAD_CASE_IDS } from './game-cases';

export interface AchievementProgress {
  solved: boolean;
  rating: GameRating | null;
  misjudgments: number;
  foundClues: string[];
}

export type AchievementProgressMap = Record<
  string,
  AchievementProgress | undefined
>;

export function computeAchievements(
  progress: AchievementProgressMap,
): GameAchievementPublic[] {
  const solvedCount = CASE_DEFS.filter(
    (def) => progress[def.id]?.solved === true,
  ).length;
  const threadSolvedCount = THREAD_CASE_IDS.filter(
    (id) => progress[id]?.solved === true,
  ).length;
  const threadComplete = threadSolvedCount === THREAD_CASE_IDS.length;
  const anyS = CASE_DEFS.some((def) => progress[def.id]?.rating === 'S');
  const allThreadS = THREAD_CASE_IDS.every(
    (id) => progress[id]?.rating === 'S',
  );
  const anyNoMisjudge = CASE_DEFS.some((def) => {
    const prog = progress[def.id];
    return prog?.solved === true && prog.misjudgments === 0;
  });
  const anyAllClues = CASE_DEFS.some((def) => {
    const prog = progress[def.id];
    return prog?.solved === true && prog.foundClues.length >= def.clues.length;
  });
  const sixthSolved = progress[SIXTH_CASE_ID]?.solved === true;
  const fullClear = CASE_DEFS.every(
    (def) => progress[def.id]?.solved === true,
  );

  const unlocked: Record<GameAchievementId, boolean> = {
    first_close: solvedCount >= 1,
    s_rank: anyS,
    no_misjudge: anyNoMisjudge,
    clue_hunter: anyAllClues,
    thread_complete: threadComplete,
    all_s: allThreadS,
    sixth_unlocked: threadComplete,
    sixth_solved: sixthSolved,
    full_clear: fullClear,
  };

  return GAME_ACHIEVEMENTS.map((item) => {
    const isUnlocked: boolean = unlocked[item.id];
    return {
      id: item.id,
      title: isUnlocked ? item.title : '██████',
      description: isUnlocked
        ? item.description
        : '正式解锁后显示成就名称与达成细节。',
      unlocked: isUnlocked,
    };
  });
}