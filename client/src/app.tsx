import { StartupRecovery } from './startup-recovery';
import React from 'react';
import { Route, Routes } from 'react-router-dom';

import GamePage from './pages/GamePage/GamePage';
import NotFound from './pages/NotFound/NotFound';

const RoutesComponent = () => {
  return (
    <Routes>
      <Route index element={<GamePage />} />
      <Route path="case/:caseId" element={<GamePage />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};

export default function ApplicationRoutes() {
  return <StartupRecovery><RoutesComponent /></StartupRecovery>;
}
