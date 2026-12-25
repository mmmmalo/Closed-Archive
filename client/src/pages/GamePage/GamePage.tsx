import React from 'react';
import './game.css';
import BootGate from './BootGate';
import OsShell from './os/OsShell';

const GamePage: React.FC = () => {
  return (
    <BootGate>
      <OsShell />
    </BootGate>
  );
};

export default GamePage;
