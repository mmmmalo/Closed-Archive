import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { logger } from '@lark-apaas/client-toolkit/logger';
import { CarViewer } from '@client/src/assets/car/car-viewer.js';
import { SceneViewer } from '@client/src/assets/scene/scene-viewer.js';
import type { GamePart, SceneViewerKind } from '@shared/api.interface';

interface SceneViewerApi {
  setExplode: (value: number) => void;
  setHiddenParts: (ids: string[]) => void;
  setGhost: (on: boolean) => void;
  select: (id: string, focus?: boolean) => void;
  home: (immediate?: boolean, ex?: number) => void;
  view: (type: 'top' | 'side' | 'front') => void;
  destroy: () => void;
}

export interface CrimeSceneHandle {
  selectPart: (id: string, focus: boolean) => void;
  setExplode: (value: number) => void;
  setGhost: (on: boolean) => void;
  resetCamera: () => void;
  resetAll: () => void;
  view: (type: 'top' | 'side' | 'front') => void;
}

interface CrimeSceneProps {
  sceneKey: string;
  viewerKind: SceneViewerKind;
  parts: GamePart[];
  labels: string[];
  labelThresholds?: Record<string, number>;
  explodePercent: number;
  hiddenPartIds: string[];
  selectedPartId: string;
  ghost: boolean;
  onPickPart: (partId: string) => void;
  onExplodeChange: (percent: number) => void;
  onModeChange: (mode: '3d' | 'fallback') => void;
}

const CrimeScene = forwardRef<CrimeSceneHandle, CrimeSceneProps>(
  (
    {
      sceneKey,
      viewerKind,
      parts,
      labels,
      labelThresholds,
      explodePercent,
      hiddenPartIds,
      selectedPartId,
      ghost,
      onPickPart,
      onExplodeChange,
      onModeChange,
    },
    ref,
  ) => {
    const hostRef = useRef<HTMLDivElement>(null);
    const viewerRef = useRef<SceneViewerApi | null>(null);
    const pickRef = useRef(onPickPart);
    const explodeRef = useRef(onExplodeChange);
    const modeRef = useRef(onModeChange);
    const partsRef = useRef(parts);
    const labelsRef = useRef(labels);
    const thresholdsRef = useRef(labelThresholds);
    const hiddenRef = useRef(hiddenPartIds);
    const [failed, setFailed] = useState(false);

    pickRef.current = onPickPart;
    explodeRef.current = onExplodeChange;
    modeRef.current = onModeChange;
    partsRef.current = parts;
    labelsRef.current = labels;
    thresholdsRef.current = labelThresholds;
    hiddenRef.current = hiddenPartIds;

    useEffect(() => {
      const host = hostRef.current;
      if (!host) return undefined;
      let viewer: SceneViewerApi | null = null;
      try {
        const handlePick = (
          partId: string,
          source: 'scene' | 'label',
        ): void => {
          if (source !== 'label') viewerRef.current?.select(partId, false);
          pickRef.current(partId);
        };
        viewer =
          viewerKind === 'car'
            ? new CarViewer(host, partsRef.current, handlePick, {
                labels: labelsRef.current,
              })
            : new SceneViewer(host, partsRef.current, handlePick, {
                labels: labelsRef.current,
                labelThresholds: thresholdsRef.current,
                theme: sceneKey.split(':')[0],
              });
        viewerRef.current = viewer;
        viewer.setHiddenParts(hiddenRef.current);
        setFailed(false);
        modeRef.current('3d');
        const handleExplode = (event: Event): void => {
          const detail = (event as CustomEvent<number>).detail;
          if (typeof detail === 'number' && Number.isFinite(detail)) {
            explodeRef.current(Math.round(detail * 100));
          }
        };
        host.addEventListener('explode-change', handleExplode);
        return () => {
          host.removeEventListener('explode-change', handleExplode);
          viewer?.destroy();
          viewerRef.current = null;
        };
      } catch (error) {
        host.replaceChildren();
        logger.error('三维现场初始化失败', error);
        setFailed(true);
        modeRef.current('fallback');
        return undefined;
      }
    }, [sceneKey]);

    useEffect(() => {
      viewerRef.current?.setGhost(ghost);
    }, [ghost]);

    useEffect(() => {
      viewerRef.current?.setHiddenParts(hiddenPartIds);
    }, [hiddenPartIds]);

    useImperativeHandle(
      ref,
      () => ({
        selectPart: (id, focus) => viewerRef.current?.select(id, focus),
        setExplode: (value) => viewerRef.current?.setExplode(value),
        setGhost: (on) => viewerRef.current?.setGhost(on),
        resetCamera: () => viewerRef.current?.home(true),
        resetAll: () => {
          viewerRef.current?.setExplode(0);
          viewerRef.current?.home(true, 0);
        },
        view: (type) => viewerRef.current?.view(type),
      }),
      [],
    );

    const hiddenSet = new Set(hiddenPartIds);
    const visibleParts = parts.filter(
      (part) =>
        !hiddenSet.has(part.id) &&
        (!labelThresholds ||
          (labelThresholds[part.id] ?? 0) * 100 <= explodePercent + 0.5),
    );
    const zones = Array.from(new Set(visibleParts.map((part) => part.zone)));

    return (
      <>
        <div
          ref={hostRef}
          className="scene-host"
          hidden={failed}
          aria-label="可拆解的三维案发现场"
        />
        {failed ? (
          <div className="scene-fallback">
            <p className="scene-fallback-kicker">三维视图不可用</p>
            <p className="scene-fallback-text">
              {labelThresholds
                ? '当前环境无法创建三维画布。推动下方「拆解」滑杆，拆解后会显露可勘验的部位。'
                : '当前环境无法创建三维画布。仍可通过下方结构索引选择部位并完成勘验，全部线索与推理均可正常进行。'}
            </p>
            {labelThresholds && visibleParts.length === 0 ? (
              <p className="scene-fallback-text">
                尚未拆解，当前没有显露的部位。
              </p>
            ) : null}
            <div className="scene-fallback-grid">
              {zones.map((zone) => {
                const zoneParts = visibleParts.filter((p) => p.zone === zone);
                if (zoneParts.length === 0) return null;
                return (
                  <div key={zone} className="scene-fallback-group">
                    <span className="scene-fallback-zone">{zone}</span>
                    <div className="scene-fallback-parts">
                      {zoneParts.map((part) => (
                        <button
                          key={part.id}
                          type="button"
                          className={`scene-fallback-part ${
                            selectedPartId === part.id ? 'is-selected' : ''
                          }`}
                          onClick={() => pickRef.current(part.id)}
                        >
                          {part.name}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}
      </>
    );
  },
);

CrimeScene.displayName = 'CrimeScene';

export default CrimeScene;
