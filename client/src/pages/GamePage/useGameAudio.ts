import { useCallback, useState } from 'react';

import { isAudioMuted, playGameSound, setAudioMuted } from './audio';
import type { GameSoundKind } from './audio';

export interface UseGameAudioResult {
  muted: boolean;
  toggleMuted: () => void;
  play: (kind: GameSoundKind) => void;
}

export function useGameAudio(): UseGameAudioResult {
  const [muted, setMuted] = useState<boolean>((): boolean => isAudioMuted());

  const toggleMuted = useCallback((): void => {
    const next: boolean = !muted;
    setAudioMuted(next);
    setMuted(next);
  }, [muted]);

  const play = useCallback((kind: GameSoundKind): void => {
    playGameSound(kind);
  }, []);

  return { muted, toggleMuted, play };
}
