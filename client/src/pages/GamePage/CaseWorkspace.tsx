import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { toast } from 'sonner';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  List,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { Button } from '@client/src/components/ui/button';
import { Slider } from '@client/src/components/ui/slider';
import type {
  GameClue,
  GameDeduceRequest,
  GameEndingChoice,
  GameInteraction,
} from '@shared/api.interface';
import { getGameErrorMessage } from '@client/src/lib/game-error';
import CaseDossier from './CaseDossier';
import ClueNotebook from './ClueNotebook';
import ClueRevealDialog from './ClueRevealDialog';
import CrimeScene, { type CrimeSceneHandle } from './CrimeScene';
import DeductionBoard from './DeductionBoard';
import FinalEndingDialog from './FinalEndingDialog';
import PartPanel from './PartPanel';
import ResetDialog from './ResetDialog';
import TruthDialog from './TruthDialog';
import type { NodeDraft } from './deduction-types';
import {
  useDeduceGame,
  useEndingChoice,
  useGameCase,
  useGameCases,
  useGameThread,
  useHintGame,
  useInspectGame,
  useResetGame,
} from './hooks';
import { buildReadyCaseIds, isCrossCaseReady } from './cross-case';
import { WorkspaceSkeleton } from './GameSkeletons';
import { useGameAudio } from './useGameAudio';

interface CaseWorkspaceProps {
  caseId: string;
  onBack: () => void;
}

type TabId = 'inspect' | 'clues' | 'deduce' | 'dossier';

const TABS: { id: TabId; label: string }[] = [
  { id: 'inspect', label: '勘验' },
  { id: 'clues', label: '线索本' },
  { id: 'deduce', label: '推理板' },
  { id: 'dossier', label: '案卷' },
];

const CaseWorkspace: React.FC<CaseWorkspaceProps> = ({ caseId, onBack }) => {
  const caseQuery = useGameCase(caseId);
  const casesQuery = useGameCases();
  const threadQuery = useGameThread();
  const state = caseQuery.data ?? null;
  const inspectMutation = useInspectGame();
  const deduceMutation = useDeduceGame();
  const hintMutation = useHintGame();
  const resetMutation = useResetGame();
  const endingChoiceMutation = useEndingChoice();
  const { muted, toggleMuted, play } = useGameAudio();

  const viewerRef = useRef<CrimeSceneHandle>(null);
  const [selectedPartId, setSelectedPartId] = useState<string>('ENV');
  const [activeTab, setActiveTab] = useState<TabId>('inspect');
  const [explode, setExplode] = useState<number>(0);
  const [ghost, setGhost] = useState<boolean>(false);
  const [hiddenPartIds, setHiddenPartIds] = useState<string[]>([]);
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [clueDialog, setClueDialog] = useState<GameClue | null>(null);
  const [truthOpen, setTruthOpen] = useState<boolean>(false);
  const [endingOpen, setEndingOpen] = useState<boolean>(false);
  const [sixthEndingOpen, setSixthEndingOpen] = useState<boolean>(false);
  const [resetOpen, setResetOpen] = useState<boolean>(false);
  const [resetToken, setResetToken] = useState<number>(0);
  const [replayIndex, setReplayIndex] = useState<number | null>(null);
  const [pendingInteractionId, setPendingInteractionId] = useState<
    string | null
  >(null);
  const [sceneFallback, setSceneFallback] = useState<boolean>(false);

  const clueMap = useMemo(
    () => new Map((state?.clues ?? []).map((clue) => [clue.id, clue])),
    [state?.clues],
  );

  const caseSummaries = casesQuery.data;
  const readyCaseIds = useMemo(
    () => buildReadyCaseIds(caseSummaries),
    [caseSummaries],
  );
  const availableInteractions = useMemo(
    () =>
      (state?.interactions ?? []).filter((item) =>
        isCrossCaseReady(item, readyCaseIds),
      ),
    [state?.interactions, readyCaseIds],
  );

  const hiddenPartSet = useMemo(() => new Set(hiddenPartIds), [hiddenPartIds]);
  const threadOverview = threadQuery.data ?? null;
  const threadFragment =
    threadOverview?.fragments.find((item) => item.caseId === caseId) ?? null;

  const sceneLabels = useMemo(() => {
    const ids: string[] = [];
    const parts = state?.parts ?? [];
    for (const interaction of availableInteractions) {
      if (interaction.partId === 'ENV') continue;
      if (ids.includes(interaction.partId)) continue;
      if (!parts.some((part) => part.id === interaction.partId)) continue;
      ids.push(interaction.partId);
    }
    return ids.slice(0, 10);
  }, [state?.parts, availableInteractions]);

  const revealThresholds = useMemo(() => {
    const map: Record<string, number> = {};
    const withInteractions = new Set<string>();
    const interactionParts = new Set<string>();
    const availableParts = new Set<string>();
    for (const part of state?.parts ?? []) map[part.id] = 0;
    for (const interaction of state?.interactions ?? []) {
      if (interaction.partId === 'ENV') continue;
      interactionParts.add(interaction.partId);
      if (isCrossCaseReady(interaction, readyCaseIds)) {
        availableParts.add(interaction.partId);
      }
    }
    for (const interaction of availableInteractions) {
      if (interaction.partId === 'ENV') continue;
      if (!withInteractions.has(interaction.partId)) {
        map[interaction.partId] = interaction.minExplode;
        withInteractions.add(interaction.partId);
      } else {
        map[interaction.partId] = Math.min(
          map[interaction.partId] ?? 1,
          interaction.minExplode,
        );
      }
    }
    // 勘验点全被跨案门控的部位暂不投影（阈值 2 = 200%，拆解满也不显露）
    for (const partId of interactionParts) {
      if (!availableParts.has(partId)) map[partId] = 2;
    }
    return map;
  }, [state?.parts, state?.interactions, availableInteractions, readyCaseIds]);

  const revealAfterExplode = state?.viewer === 'primitive';

  const partStats = useMemo(() => {
    const stats = new Map<string, { found: number; total: number }>();
    for (const interaction of availableInteractions) {
      const entry = stats.get(interaction.partId) ?? { found: 0, total: 0 };
      entry.total += 1;
      if (interaction.found) entry.found += 1;
      stats.set(interaction.partId, entry);
    }
    return stats;
  }, [availableInteractions]);

  const zoneParts = useMemo(() => {
    const parts = (state?.parts ?? []).filter(
      (part) =>
        !revealAfterExplode ||
        (revealThresholds[part.id] ?? 0) * 100 <= explode + 0.5,
    );
    const zones: string[] = [];
    for (const part of parts) {
      if (!zones.includes(part.zone)) zones.push(part.zone);
    }
    return zones
      .map((zone) => ({
        zone,
        parts: parts.filter((part) => part.zone === zone),
      }))
      .filter((group) => group.parts.length > 0);
  }, [state?.parts, revealAfterExplode, revealThresholds, explode]);

  const replaySteps = state?.truth?.replay ?? null;

  const sceneKey = useMemo(() => {
    if (!state) return caseId;
    return `${caseId}:${state.viewer}:${state.parts
      .map((part) => part.id)
      .join(',')}`;
  }, [caseId, state?.viewer, state?.parts]);

  useEffect(() => {
    if (replayIndex === null) return;
    if (!replaySteps || replaySteps.length === 0) {
      setReplayIndex(null);
      return;
    }
    const step = replaySteps[replayIndex];
    if (!step) {
      setReplayIndex(null);
      return;
    }
    const pct = Math.round(step.explode * 100);
    if (step.partId) {
      viewerRef.current?.selectPart(step.partId, true);
      setSelectedPartId(step.partId);
    } else {
      setSelectedPartId('ENV');
    }
    viewerRef.current?.setExplode(pct / 100);
    setExplode(pct);
  }, [replayIndex, replaySteps]);

  const handleSideTabSelect = useCallback((tabId: TabId) => {
    setActiveTab(tabId);
    if (window.matchMedia('(max-width: 980px)').matches) {
      requestAnimationFrame(() => {
        document
          .getElementById('game-side-panel')
          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  }, []);

  if (caseQuery.isLoading || (!state && !caseQuery.isError)) {
    return <WorkspaceSkeleton />;
  }

  if (caseQuery.isError || !state) {
    return (
      <div className="sealed-app game-error">
        <div className="sc-error-card" role="alert">
          <span className="sc-kicker">CASE FILE ERROR</span>
          <h1>案卷调取失败</h1>
          <p>
            {getGameErrorMessage(
              caseQuery.error,
              '无法读取案件内容，请稍后重试。',
            )}
          </p>
          <div className="sc-error-actions">
            <Button type="button" onClick={() => void caseQuery.refetch()}>
              重新调取
            </Button>
            <Button type="button" variant="outline" onClick={onBack}>
              返回档案室
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const { meta, parts, clues, nodes, progress, truth } = state;
  const selectedPart =
    selectedPartId === 'ENV'
      ? null
      : parts.find((part) => part.id === selectedPartId) ?? null;
  const selectedPartName = selectedPart?.name ?? '现场环境';
  const selectedPartZone = selectedPart?.zone ?? null;
  const partInteractions = availableInteractions.filter(
    (item) => item.partId === selectedPartId,
  );
  const selectedPartHidden = selectedPart
    ? hiddenPartSet.has(selectedPart.id)
    : false;
  const envStats = partStats.get('ENV');
  const replayStep =
    replayIndex !== null && truth ? truth.replay[replayIndex] : null;

  const selectPart = (partId: string, focus: boolean): void => {
    if (partId !== 'ENV') {
      setHiddenPartIds((previous) =>
        previous.includes(partId)
          ? previous.filter((id) => id !== partId)
          : previous,
      );
    }
    setSelectedPartId(partId);
    setActiveTab('inspect');
    setDrawerOpen(false);
    if (focus && partId !== 'ENV') {
      viewerRef.current?.selectPart(partId, true);
    }
  };

  const handleTogglePartHidden = (partId: string): void => {
    if (partId === 'ENV') return;
    setHiddenPartIds((previous) =>
      previous.includes(partId)
        ? previous.filter((id) => id !== partId)
        : [...previous, partId],
    );
  };

  const handleExplodeChange = (values: number[]): void => {
    const value = values[0] ?? 0;
    setExplode(value);
    viewerRef.current?.setExplode(value / 100);
  };

  const handleToggleGhost = (): void => {
    const next = !ghost;
    setGhost(next);
    viewerRef.current?.setGhost(next);
  };

  const handleInspect = async (interaction: GameInteraction): Promise<void> => {
    if (interaction.found) {
      const clue = clueMap.get(interaction.id);
      if (clue) setClueDialog(clue);
      return;
    }
    setPendingInteractionId(interaction.id);
    try {
      const res = await inspectMutation.mutateAsync({
        caseId,
        body: {
          interactionId: interaction.id,
          explode: Math.max(0, Math.min(1, explode / 100)),
        },
      });
      if (res.clue) {
        setClueDialog(res.clue);
        if (!res.alreadyFound) play('clue');
      }
    } catch (error) {
      toast.error(getGameErrorMessage(error, '勘验失败，请稍后重试。'));
    } finally {
      setPendingInteractionId(null);
    }
  };

  const handleDeduce = async (
    nodeId: string,
    draft: NodeDraft,
  ): Promise<boolean> => {
    const node = nodes.find((item) => item.id === nodeId);
    if (!node) return false;
    const body: GameDeduceRequest = {
      nodeId,
      evidence: draft.evidence,
      note: draft.note,
    };
    if (node.kind === 'choice') {
      body.slots = draft.slots;
    } else {
      body.order = draft.order;
    }
    try {
      const res = await deduceMutation.mutateAsync({ caseId, body });
      if (res.solvedNow) {
        play('solve');
        setReplayIndex(null);
        setTruthOpen(true);
      } else {
        const verdict = res.state.nodes.find(
          (item) => item.id === nodeId,
        )?.lastVerdict;
        if (verdict === 'wrong') play('wrong');
        else if (verdict === 'ok') play('lock');
      }
      return true;
    } catch (error) {
      toast.error(getGameErrorMessage(error, '校验失败，请稍后重试。'));
      return false;
    }
  };

  const handleHint = async (nodeId: string): Promise<void> => {
    try {
      await hintMutation.mutateAsync({ caseId, body: { nodeId } });
    } catch (error) {
      toast.error(getGameErrorMessage(error, '获取提示失败，请稍后重试。'));
    }
  };

  const handleEndingChoice = (choice: GameEndingChoice): void => {
    endingChoiceMutation.mutate(choice, {
      onError: (error) => {
        toast.error(getGameErrorMessage(error, '抉择失败，请稍后重试。'));
      },
    });
  };

  const handleResetConfirm = async (): Promise<void> => {
    try {
      await resetMutation.mutateAsync({ caseId });
      setResetOpen(false);
      setTruthOpen(false);
      setReplayIndex(null);
      setClueDialog(null);
      setSelectedPartId('ENV');
      setActiveTab('inspect');
      setExplode(0);
      setGhost(false);
      setHiddenPartIds([]);
      setResetToken((value) => value + 1);
      viewerRef.current?.resetAll();
      toast.success('已重置本案的勘验与推理记录。');
    } catch (error) {
      toast.error(getGameErrorMessage(error, '重置失败，请稍后重试。'));
    }
  };

  const handleReplayStart = (): void => {
    setTruthOpen(false);
    setActiveTab('inspect');
    setHiddenPartIds([]);
    setReplayIndex(0);
  };

  return (
    <div className="sealed-app game-shell">
      <header className="game-topbar">
        <div className="game-topbar-left">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="sc-back-btn"
            onClick={onBack}
          >
            <ArrowLeft aria-hidden="true" />
            档案室
          </Button>
          <div className="game-title-block">
            <span className="sc-kicker">
              CASE {String(meta.index).padStart(2, '0')} · {meta.location}
            </span>
            <h1>{meta.title}</h1>
            <span className="game-subtitle">{meta.subtitle}</span>
          </div>
        </div>
        <div className="game-topbar-right">
          <div className="sc-progress-pills" aria-label="侦办进度">
            <span>
              线索 <strong>{progress.foundClues}</strong>/{progress.totalClues}
            </span>
            <span>
              推理 <strong>{progress.lockedNodes}</strong>/{progress.totalNodes}
            </span>
          </div>
          {progress.solved ? (
            <Button
              type="button"
              size="sm"
              className="sc-truth-btn"
              onClick={() => setTruthOpen(true)}
            >
              结案报告
              {progress.rating ? (
                <span className="sc-rating-mini">{progress.rating}</span>
              ) : null}
            </Button>
          ) : null}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="sc-audio-btn"
            aria-label={muted ? '开启音效' : '关闭音效'}
            aria-pressed={!muted}
            onClick={toggleMuted}
          >
            {muted ? (
              <VolumeX aria-hidden="true" />
            ) : (
              <Volume2 aria-hidden="true" />
            )}
          </Button>
        </div>
      </header>

      <main className="game-main">
        <section className="game-scene explore" aria-label="三维案发现场">
          <CrimeScene
            ref={viewerRef}
            sceneKey={sceneKey}
            viewerKind={state.viewer}
            parts={parts}
            labels={sceneLabels}
            labelThresholds={
              revealAfterExplode ? revealThresholds : undefined
            }
            explodePercent={explode}
            hiddenPartIds={hiddenPartIds}
            selectedPartId={selectedPartId}
            ghost={ghost}
            onPickPart={(partId) => selectPart(partId, false)}
            onExplodeChange={(percent) => setExplode(percent)}
            onModeChange={(mode) => setSceneFallback(mode === 'fallback')}
          />

          <div className="scene-hud" hidden={sceneFallback}>
            <span className="sc-kicker">现场勘验</span>
            <strong>{selectedPartName}</strong>
            <span>
              {sceneFallback
                ? '三维视图不可用 · 请从下方结构索引选择部位'
                : '拖动旋转 · 点击部件 · 拆解查看内部'}
            </span>
          </div>

          <div
            className="scene-views"
            role="group"
            aria-label="视角与显示控制"
            hidden={sceneFallback}
          >
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="sc-chip"
              onClick={() => viewerRef.current?.resetCamera()}
            >
              复位
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="sc-chip"
              onClick={() => viewerRef.current?.view('top')}
            >
              俯视
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="sc-chip"
              onClick={() => viewerRef.current?.view('side')}
            >
              侧视
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="sc-chip"
              onClick={() => viewerRef.current?.view('front')}
            >
              前视
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className={`sc-chip ${ghost ? 'is-active' : ''}`}
              aria-pressed={ghost}
              onClick={handleToggleGhost}
            >
              {ghost ? '关闭透视' : '透视外壳'}
            </Button>
          </div>

          {drawerOpen ? (
            <div className="scene-drawer" role="dialog" aria-label="部位索引">
              <div className="scene-drawer-head">
                <div>
                  <span className="sc-kicker">STRUCTURE</span>
                  <strong>部位索引</strong>
                </div>
                <button
                  type="button"
                  className="sc-icon-btn"
                  aria-label="关闭部位索引"
                  onClick={() => setDrawerOpen(false)}
                >
                  <X aria-hidden="true" />
                </button>
              </div>
              <div className="scene-drawer-body">
                <button
                  type="button"
                  className={`scene-part ${
                    selectedPartId === 'ENV' ? 'is-active' : ''
                  }`}
                  onClick={() => selectPart('ENV', false)}
                >
                  <span>现场环境</span>
                  {envStats ? (
                    <small>
                      {envStats.found}/{envStats.total}
                    </small>
                  ) : null}
                </button>
                {zoneParts.map((group) => (
                  <div key={group.zone} className="scene-part-group">
                    <span className="scene-part-zone">{group.zone}</span>
                    {group.parts.map((part) => {
                      const stat = partStats.get(part.id);
                      const partHidden = hiddenPartSet.has(part.id);
                      return (
                        <div
                          key={part.id}
                          className={`scene-part-row ${
                            partHidden ? 'is-hidden-part' : ''
                          }`}
                        >
                          <button
                            type="button"
                            className={`scene-part ${
                              selectedPartId === part.id ? 'is-active' : ''
                            } ${partHidden ? 'is-hidden-part' : ''}`}
                            onClick={() => selectPart(part.id, true)}
                          >
                            <span>{part.name}</span>
                            {stat ? (
                              <small>
                                {stat.found}/{stat.total}
                              </small>
                            ) : null}
                          </button>
                          <button
                            type="button"
                            className={`scene-part-eye ${
                              partHidden ? 'is-hidden' : ''
                            }`}
                            aria-label={`${partHidden ? '显示' : '隐藏'}${part.name}`}
                            aria-pressed={partHidden}
                            onClick={() => handleTogglePartHidden(part.id)}
                          >
                            {partHidden ? (
                              <EyeOff aria-hidden="true" />
                            ) : (
                              <Eye aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {replayStep ? (
            <div className="replay-bar" role="status">
              <div className="replay-text">
                <span className="sc-kicker">
                  真相还原 {replayIndex !== null ? replayIndex + 1 : 1} /{' '}
                  {truth?.replay.length ?? 0}
                </span>
                <p>{replayStep.text}</p>
              </div>
              <div className="replay-actions">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={replayIndex === null || replayIndex <= 0}
                  onClick={() =>
                    setReplayIndex((value) =>
                      value === null ? null : Math.max(0, value - 1),
                    )
                  }
                >
                  上一步
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={
                    replayIndex === null ||
                    !truth ||
                    replayIndex >= truth.replay.length - 1
                  }
                  onClick={() =>
                    setReplayIndex((value) =>
                      value === null || !truth
                        ? value
                        : Math.min(truth.replay.length - 1, value + 1),
                    )
                  }
                >
                  下一步
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setReplayIndex(null)}
                >
                  退出还原
                </Button>
              </div>
            </div>
          ) : null}

          <div className="explore-controls scene-controls">
            <div className="sc-explode">
              <span className="sc-explode-label">拆解</span>
              <Slider
                value={[explode]}
                min={0}
                max={100}
                step={1}
                aria-label="拆解进度"
                className="sc-slider"
                onValueChange={handleExplodeChange}
              />
              <output className="sc-explode-value">{explode}%</output>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="sc-drawer-btn"
              aria-expanded={drawerOpen}
              onClick={() => setDrawerOpen((value) => !value)}
            >
              <List aria-hidden="true" />
              部位索引
            </Button>
          </div>
        </section>

        <aside className="game-side">
          <div className="side-tabs" role="tablist" aria-label="案件工具">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={`side-tab-${tab.id}`}
                aria-selected={activeTab === tab.id}
                aria-controls="game-side-panel"
                className={`side-tab ${activeTab === tab.id ? 'is-active' : ''}`}
                onClick={() => handleSideTabSelect(tab.id)}
              >
                {tab.label}
                {tab.id === 'clues' ? (
                  <span className="side-tab-count">{clues.length}</span>
                ) : null}
                {tab.id === 'deduce' ? (
                  <span className="side-tab-count">
                    {progress.lockedNodes}/{progress.totalNodes}
                  </span>
                ) : null}
              </button>
            ))}
          </div>
          <div
            className="side-body"
            id="game-side-panel"
            role="tabpanel"
            aria-labelledby={`side-tab-${activeTab}`}
          >
            {activeTab === 'inspect' ? (
              <PartPanel
                selectedPartId={selectedPartId}
                partName={selectedPartName}
                partZone={selectedPartZone}
            interactions={partInteractions}
            clueMap={clueMap}
            explode={explode}
                pendingId={pendingInteractionId}
                revealAfterExplode={revealAfterExplode}
                readyCaseIds={readyCaseIds}
                isHidden={selectedPartHidden}
                onToggleHidden={() => handleTogglePartHidden(selectedPartId)}
                onInspect={(interaction) => void handleInspect(interaction)}
                onOpenClue={setClueDialog}
              />
            ) : null}
            {activeTab === 'clues' ? (
              <ClueNotebook
                clues={clues}
                totalClues={progress.totalClues}
                caseSummaries={caseSummaries}
                onOpenClue={setClueDialog}
              />
            ) : null}
            {activeTab === 'deduce' ? (
              <DeductionBoard
                key={`${caseId}-${resetToken}`}
                caseId={caseId}
                resetToken={resetToken}
                nodes={nodes}
                clues={clues}
                misjudgments={progress.misjudgments}
                hintsUsed={progress.hintsUsed}
                onSubmit={handleDeduce}
                onHint={handleHint}
              />
            ) : null}
            {activeTab === 'dossier' ? (
              <CaseDossier
                meta={meta}
                thread={threadFragment}
                threadOverview={threadOverview}
                onResetRequest={() => setResetOpen(true)}
              />
            ) : null}
          </div>
        </aside>
      </main>

      <ClueRevealDialog
        clue={clueDialog}
        open={clueDialog !== null}
        caseSummaries={caseSummaries}
        onOpenChange={(open) => {
          if (!open) setClueDialog(null);
        }}
      />

      <TruthDialog
        open={truthOpen}
        onOpenChange={setTruthOpen}
        meta={meta}
        truth={truth}
        rating={progress.rating}
        progress={progress}
        threadFragment={threadFragment}
        threadOverview={threadOverview}
        onReplay={handleReplayStart}
        onOpenFinal={() => {
          setTruthOpen(false);
          setEndingOpen(true);
          play('unlock');
        }}
        onOpenSixthFinal={() => {
          setTruthOpen(false);
          setSixthEndingOpen(true);
          play('unlock');
        }}
        onResetRequest={() => {
          setTruthOpen(false);
          setResetOpen(true);
        }}
        onBack={onBack}
      />

      <FinalEndingDialog
        open={endingOpen}
        onOpenChange={setEndingOpen}
        ending={threadOverview?.ending ?? null}
        onBack={onBack}
      />

      <FinalEndingDialog
        open={sixthEndingOpen}
        onOpenChange={setSixthEndingOpen}
        ending={threadOverview?.sixthEnding ?? null}
        choiceRequired={
          (threadOverview?.sixthSolved ?? false) &&
          !threadOverview?.endingChoice
        }
        onChoose={handleEndingChoice}
        onBack={onBack}
      />

      <ResetDialog
        open={resetOpen}
        pending={resetMutation.isPending}
        onOpenChange={setResetOpen}
        onConfirm={() => void handleResetConfirm()}
      />
    </div>
  );
};

export default CaseWorkspace;
