import React, { useState } from 'react';
import { Sidebar, Tab } from './components/Sidebar';
import { Dashboard } from './components/Dashboard';
import { Chat } from './components/Chat';
import { Architecture } from './components/Architecture';
import { CodeReview } from './components/CodeReview';
import { Settings } from './components/Settings';
import { Documentation } from './components/Documentation';
import { Refactoring } from './components/Refactoring';

export default function App() {
  const [currentTab, setCurrentTab] = useState<Tab>('dashboard');
  const [currentRepoId, setCurrentRepoId] = useState<string | null>(null);

  return (
    <div className="flex h-screen bg-background text-foreground overflow-hidden font-sans">
      <Sidebar currentTab={currentTab} onTabChange={setCurrentTab} currentRepoId={currentRepoId} />
      
      <main className="flex-1 relative flex flex-col h-full overflow-hidden">
        {currentTab === 'dashboard' && <Dashboard onRepoSelect={(id) => { setCurrentRepoId(id); setCurrentTab('chat'); }} />}
        {currentTab === 'chat' && <Chat repoId={currentRepoId} />}
        {currentTab === 'architecture' && <Architecture repoId={currentRepoId} />}
        {currentTab === 'review' && <CodeReview repoId={currentRepoId} />}
        {currentTab === 'settings' && <Settings />}
        {currentTab === 'docs' && <Documentation repoId={currentRepoId} />}
        {currentTab === 'refactor' && <Refactoring repoId={currentRepoId} />}
      </main>
    </div>
  );
}

