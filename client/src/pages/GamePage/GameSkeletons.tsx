import React from 'react';
import { Skeleton } from '@client/src/components/ui/skeleton';

export const LandingSkeleton: React.FC = () => {
  return (
    <div className="os-archive" aria-label="案卷目录加载中">
      <section className="case-list" aria-hidden="true">
        <div className="section-head">
          <Skeleton className="sc-skel sc-skel-label" />
        </div>
        <div className="case-list-items">
          {[0, 1, 2, 3, 4, 5].map((item) => (
            <div key={item} className="sc-skel-case">
              <Skeleton className="sc-skel sc-skel-label" />
              <Skeleton className="sc-skel sc-skel-case-title" />
              <Skeleton className="sc-skel sc-skel-text" />
              <Skeleton className="sc-skel sc-skel-text short" />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export const WorkspaceSkeleton: React.FC = () => {
  return (
    <div className="sealed-app game-shell">
      <header className="game-topbar" aria-hidden="true">
        <Skeleton className="sc-skel sc-skel-label" />
        <Skeleton className="sc-skel sc-skel-case-title" />
        <Skeleton className="sc-skel sc-skel-label" />
      </header>
      <main className="game-main" aria-hidden="true">
        <section className="game-scene">
          <Skeleton className="sc-skel sc-skel-scene" />
        </section>
        <aside className="game-side">
          <div className="side-tabs">
            <Skeleton className="sc-skel sc-skel-tab" />
            <Skeleton className="sc-skel sc-skel-tab" />
            <Skeleton className="sc-skel sc-skel-tab" />
            <Skeleton className="sc-skel sc-skel-tab" />
          </div>
          <div className="sc-skel-side-body">
            <Skeleton className="sc-skel sc-skel-case-title" />
            <Skeleton className="sc-skel sc-skel-text" />
            <Skeleton className="sc-skel sc-skel-row" />
            <Skeleton className="sc-skel sc-skel-row" />
            <Skeleton className="sc-skel sc-skel-row" />
          </div>
        </aside>
      </main>
    </div>
  );
};
