import React from 'react';
import { createRoot } from 'react-dom/client';
import { createPortal } from 'react-dom';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import GamePage from '@client/src/pages/GamePage/GamePage';
import { Toaster } from '@client/src/components/ui/sonner';
import '@client/src/offline/offline.css';

class MemoryStorage implements Storage {
  [name: string]: unknown;
  private map = new Map<string, string>();
  get length(): number {
    return this.map.size;
  }
  clear(): void {
    this.map.clear();
  }
  getItem(key: string): string | null {
    return this.map.has(key) ? (this.map.get(key) as string) : null;
  }
  key(index: number): string | null {
    return Array.from(this.map.keys())[index] ?? null;
  }
  removeItem(key: string): void {
    this.map.delete(key);
  }
  setItem(key: string, value: string): void {
    this.map.set(key, String(value));
  }
}

const guardStorage = (name: 'localStorage' | 'sessionStorage'): void => {
  try {
    const store: Storage = window[name];
    store.setItem('__probe__', '1');
    store.removeItem('__probe__');
  } catch {
    Object.defineProperty(window, name, {
      value: new MemoryStorage(),
      configurable: true,
    });
  }
};
guardStorage('localStorage');
guardStorage('sessionStorage');

const queryClient = new QueryClient();

const OfflineApp: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <HashRouter>
        <Routes>
          <Route index element={<GamePage />} />
          <Route path="case/:caseId" element={<GamePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        {createPortal(<Toaster />, document.body)}
      </HashRouter>
    </QueryClientProvider>
  );
};

createRoot(document.getElementById('root')!).render(<OfflineApp />);
