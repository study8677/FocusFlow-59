import React from 'react';
import { createRoot } from 'react-dom/client';
import { SettingsForm } from '../../components/SettingsForm';

createRoot(document.getElementById('root')!).render(
  <SettingsForm
    initialWork={50}
    initialBreak={10}
    initialSound={true}
    initialAutoStartBreak={false}
    initialAutoStartWork={false}
    onSave={() => {}}
    onCancel={() => {}}
  />,
);
