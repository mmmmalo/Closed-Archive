import type { GamePart } from '@shared/api.interface';

export interface SceneViewerOptions {
  labels?: string[];
  labelThresholds?: Record<string, number>;
  theme?: string;
}

export class SceneViewer {
  constructor(
    host: HTMLElement,
    objects: GamePart[],
    onPick: (partId: string, source: 'scene' | 'label') => void,
    options?: SceneViewerOptions,
  );
  progress: number;
  targetProgress: number;
  selected: string | null;
  setExplode(value: number): void;
  setHiddenParts(ids: string[]): void;
  setGhost(on: boolean): void;
  select(id: string, focus?: boolean): void;
  home(immediate?: boolean, ex?: number): void;
  view(type: 'top' | 'side' | 'front'): void;
  destroy(): void;
}
