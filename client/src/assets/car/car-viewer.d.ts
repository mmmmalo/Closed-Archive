export interface CarViewerObject {
  id: string;
  name: string;
  zone: string;
  type: string;
  position: number[];
  explode: number[];
}

export interface CarViewerOptions {
  labels?: string[];
}

export class CarViewer {
  constructor(
    host: HTMLElement,
    objects: CarViewerObject[],
    onPick: (partId: string, source: 'scene' | 'label') => void,
    options?: CarViewerOptions,
  );
  progress: number;
  targetProgress: number;
  selected: string | null;
  narrow: boolean;
  setExplode(value: number): void;
  setHiddenParts(ids: string[]): void;
  setGhost(on: boolean): void;
  setSystem(system: string): void;
  setEnergy(on: boolean): void;
  setMotion(on: boolean): void;
  select(id: string, focus?: boolean): void;
  home(immediate?: boolean, ex?: number): void;
  view(type: 'top' | 'side' | 'front'): void;
  move(to: unknown, target: unknown): void;
  destroy(): void;
}
