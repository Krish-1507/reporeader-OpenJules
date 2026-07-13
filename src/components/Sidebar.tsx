import { apiFetch } from "../utils/api";
import React, { useEffect, useState } from 'react';
import { cn } from '../lib/utils';
import { Code2, GitBranch, LayoutDashboard, MessageSquare, BookOpen, Settings, FileSearch, Wrench, Plus, Loader2 } from 'lucide-react';
import { Repo } from '../types';

export type Tab = 'dashboard' | 'chat' | 'architecture' | 'review' | 'docs' | 'refactor' | 'settings';

interface SidebarProps {
  currentTab: Tab;
  onTabChange: (tab: Tab) => void;
  currentRepoId: string | null;
}

export function Sidebar({ currentTab, onTabChange, currentRepoId }: SidebarProps) {
  const [repos, setRepos] = useState<Repo[]>([]);
  const [userName, setUserName] = useState('');

  useEffect(() => {
    apiFetch('/api/repos').then(res => res.json()).then(data => setRepos(data || []));
    const un = localStorage.getItem('repo_user_name');
    if (un) setUserName(un);
  }, [currentRepoId]);

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'chat', label: 'Chat', icon: MessageSquare },
    { id: 'architecture', label: 'Architecture', icon: Code2 },
    { id: 'review', label: 'Code Review', icon: FileSearch },
    { id: 'docs', label: 'Documentation', icon: BookOpen },
    { id: 'refactor', label: 'Refactoring', icon: Wrench },
    { id: 'settings', label: 'Settings', icon: Settings },
  ] as const;

  return (
    <div className="w-64 h-screen border-r border-border bg-muted flex flex-col">
      <div className="p-4 flex flex-col gap-4 border-b border-border bg-muted">
        <div className="flex items-center gap-2">
          <span className="font-semibold tracking-tight text-foreground text-sm">RepoReader {userName ? <span className="text-muted-foreground font-normal">by {userName}</span> : null}</span>
        </div>
        {currentRepoId && (
          <div className="flex items-center gap-2 px-3 py-1 bg-accent border border-panel-border rounded text-xs text-muted-foreground w-full">
            <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse shrink-0"></span>
            <span className="truncate">{currentRepoId}</span>
          </div>
        )}
      </div>
      
      <div className="flex-1 py-4 overflow-y-auto">
        <div className="px-3 space-y-0.5">
          <div className="px-2 pb-2 text-[10px] uppercase tracking-widest text-[#555] font-bold">Menu</div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id as Tab)}
                className={cn(
                  "w-full flex items-center gap-2 px-2 py-1.5 rounded text-sm transition-colors",
                  isActive 
                    ? "bg-accent text-accent-foreground font-medium" 
                    : "text-muted-foreground hover:bg-accent hover:text-foreground"
                )}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="p-4 border-t border-border">
        <div className="bg-primary/10 border border-primary/20 rounded p-3">
          <div className="text-[10px] text-primary font-bold uppercase mb-1">Status</div>
          <div className="text-xs text-muted-foreground flex items-center gap-2">
            <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></span>
            AI Agent Ready
          </div>
        </div>
      </div>
    </div>
  );
}
