import React, { useMemo } from 'react';
import { AnimatePresence, motion, useReducedMotion, type Variants } from 'framer-motion';
import { Lock } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@client/src/components/ui/dialog';
import { Button } from '@client/src/components/ui/button';
import { DOSSIERS, isDossierUnlocked, type Dossier } from './dossier-data';
import './archive.css';

interface DossierArchiveProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  solvedCaseIds: string[];
  sixthSolved: boolean;
}

interface DossierEntry {
  dossier: Dossier;
  unlocked: boolean;
}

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

const DossierArchive: React.FC<DossierArchiveProps> = ({
  open,
  onOpenChange,
  solvedCaseIds,
  sixthSolved,
}) => {
  const prefersReducedMotion: boolean = useReducedMotion() === true;
  const entries: DossierEntry[] = useMemo(
    () =>
      DOSSIERS.map((dossier: Dossier) => ({
        dossier,
        unlocked: isDossierUnlocked(dossier, solvedCaseIds, sixthSolved),
      })),
    [solvedCaseIds, sixthSolved],
  );
  const unlockSignature: string = useMemo(
    () =>
      entries
        .map((entry: DossierEntry) =>
          `${entry.dossier.id}:${entry.unlocked ? '1' : '0'}`,
        )
        .join('|'),
    [entries],
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sc-portal sc-dialog sc-dossier-dialog">
        <DialogHeader>
          <span className="sc-kicker">PERSONNEL FILES</span>
          <DialogTitle>人物卷宗</DialogTitle>
          <DialogDescription>
            密封层 0 的相关人员。归档进度解锁更多档案。
          </DialogDescription>
        </DialogHeader>

        <AnimatePresence mode="wait">
          <motion.div
            key={`dossier-${unlockSignature}`}
            className="sc-dossier-body"
            variants={bodyVariants}
            initial={prefersReducedMotion ? false : 'hidden'}
            animate="visible"
            exit="exit"
          >
            <ul className="sc-dossier-grid">
              {entries.map((entry: DossierEntry) => {
                const { dossier, unlocked } = entry;
                return (
                  <motion.li
                    key={dossier.id}
                    variants={cardVariants}
                    className={`sc-dossier-card ${
                      unlocked ? 'is-unlocked' : 'is-locked'
                    }`}
                    aria-label={unlocked ? `${dossier.name} 卷宗` : '未解锁卷宗'}
                  >
                    {unlocked ? (
                      <>
                        <div className="sc-dossier-card-head">
                          <h3 className="sc-dossier-name">{dossier.name}</h3>
                          <span className="sc-dossier-status">{dossier.status}</span>
                        </div>
                        <span className="sc-dossier-codename">{dossier.codename}</span>
                        <span className="sc-dossier-role">{dossier.role}</span>
                        <p className="sc-dossier-bio">{dossier.bio}</p>
                      </>
                    ) : (
                      <>
                        <div className="sc-dossier-card-head">
                          <h3 className="sc-dossier-name is-locked">▓▓▓</h3>
                          <span className="sc-dossier-lock">
                            <Lock size={13} aria-hidden="true" />
                            <span>未解锁</span>
                          </span>
                        </div>
                        <span className="sc-dossier-role">档案未解锁</span>
                        <p className="sc-dossier-bio">继续归档案件以解锁此档案。</p>
                      </>
                    )}
                  </motion.li>
                );
              })}
            </ul>
          </motion.div>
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

export default DossierArchive;
