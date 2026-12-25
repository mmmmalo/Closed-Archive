import React from 'react';
import { AnimatePresence, motion, useReducedMotion, type Variants } from 'framer-motion';
import { Award, Lock, Trophy } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@client/src/components/ui/dialog';
import { Button } from '@client/src/components/ui/button';
import { Skeleton } from '@client/src/components/ui/skeleton';
import type {
  GameAchievementPublic,
  GameAchievementsOverview,
} from '@shared/api.interface';
import './archive.css';

interface AchievementsPanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  overview: GameAchievementsOverview | null;
  loading?: boolean;
}

const SKELETON_SLOTS: number[] = [0, 1, 2, 3, 4, 5, 6, 7, 8];
const FALLBACK_TOTAL: number = 9;

const bodyVariants: Variants = {
  hidden: { opacity: 0, y: 8 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      type: 'spring',
      stiffness: 220,
      damping: 26,
      staggerChildren: 0.05,
      delayChildren: 0.04,
    },
  },
  exit: { opacity: 0, y: -6, transition: { duration: 0.12 } },
};

const cardVariants: Variants = {
  hidden: { opacity: 0, y: 12, scale: 0.985 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: 'spring', stiffness: 240, damping: 24 },
  },
  exit: { opacity: 0, y: -4, transition: { duration: 0.1 } },
};

const AchievementsPanel: React.FC<AchievementsPanelProps> = ({
  open,
  onOpenChange,
  overview,
  loading = false,
}) => {
  const prefersReducedMotion: boolean = useReducedMotion() === true;
  const unlockedCount: number = overview ? overview.unlockedCount : 0;
  const totalCount: number = overview ? overview.totalCount : FALLBACK_TOTAL;
  const achievements: GameAchievementPublic[] = overview
    ? overview.achievements
    : [];
  const progressRatio: number =
    totalCount > 0 ? Math.max(0, Math.min(1, unlockedCount / totalCount)) : 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sc-portal sc-dialog sc-ach-dialog">
        <DialogHeader>
          <span className="sc-kicker">COMMENDATIONS</span>
          <DialogTitle>成就档案</DialogTitle>
          <DialogDescription>
            {`已解锁 ${unlockedCount} / ${totalCount}`}
          </DialogDescription>
        </DialogHeader>

        <AnimatePresence mode="wait">
          {loading ? (
            <motion.div
              key="ach-loading"
              className="sc-ach-body"
              role="status"
              aria-busy="true"
              aria-label="成就加载中"
              initial={prefersReducedMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
            >
              <div className="sc-ach-meter" aria-hidden="true">
                <div className="sc-ach-meter-head">
                  <Skeleton className="sc-ach-skel-line sc-ach-skel-line--short" />
                  <Skeleton className="sc-ach-skel-badge" />
                </div>
                <Skeleton className="sc-ach-skel-bar" />
              </div>
              <div className="sc-ach-grid" aria-hidden="true">
                {SKELETON_SLOTS.map((slot: number) => (
                  <div className="sc-ach-card sc-ach-card--skeleton" key={`ach-skel-${slot}`}>
                    <div className="sc-ach-card-head">
                      <Skeleton className="sc-ach-skel-icon" />
                      <Skeleton className="sc-ach-skel-badge" />
                    </div>
                    <Skeleton className="sc-ach-skel-line" />
                    <Skeleton className="sc-ach-skel-line sc-ach-skel-line--short" />
                  </div>
                ))}
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="ach-ready"
              className="sc-ach-body"
              variants={bodyVariants}
              initial={prefersReducedMotion ? false : 'hidden'}
              animate="visible"
              exit="exit"
            >
              <div className="sc-ach-meter">
                <div className="sc-ach-meter-head">
                  <span className="sc-kicker">ARCHIVE PROGRESS</span>
                  <span className="sc-ach-count">
                    <strong>{unlockedCount}</strong>
                    {` / ${totalCount}`}
                  </span>
                </div>
                <div
                  className="sc-ach-track"
                  role="progressbar"
                  aria-label="成就解锁进度"
                  aria-valuemin={0}
                  aria-valuemax={totalCount}
                  aria-valuenow={unlockedCount}
                >
                  <span
                    className="sc-ach-fill"
                    style={{ transform: `scaleX(${progressRatio})` }}
                  />
                </div>
              </div>

              {achievements.length > 0 ? (
                <ul className="sc-ach-grid">
                  {achievements.map(
                    (achievement: GameAchievementPublic, index: number) => (
                      <motion.li
                        key={achievement.id}
                        variants={cardVariants}
                        className={`sc-ach-card ${
                          achievement.unlocked ? 'is-unlocked' : 'is-locked'
                        }`}
                        aria-label={`${achievement.title}，${
                          achievement.unlocked ? '已解锁' : '未解锁'
                        }`}
                      >
                        <div className="sc-ach-card-head">
                          <span className="sc-ach-icon">
                            {achievement.unlocked ? (
                              index % 2 === 0 ? (
                                <Trophy size={16} aria-hidden="true" />
                              ) : (
                                <Award size={16} aria-hidden="true" />
                              )
                            ) : (
                              <Lock size={16} aria-hidden="true" />
                            )}
                          </span>
                          <span className="sc-ach-state">
                            {achievement.unlocked ? '已解锁' : '未解锁'}
                          </span>
                        </div>
                        <h3 className="sc-ach-title">{achievement.title}</h3>
                        <p className="sc-ach-desc">{achievement.description}</p>
                      </motion.li>
                    ),
                  )}
                </ul>
              ) : (
                <p className="sc-ach-empty">成就档案尚未同步，请稍后再试。</p>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            关闭
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default AchievementsPanel;
