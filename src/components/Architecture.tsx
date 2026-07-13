import { apiFetch } from "../utils/api";
import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { FolderGit2, FileCode, Folder, Loader2, Database, Globe, Cpu, LayoutTemplate } from 'lucide-react';
import { Repo } from '../types';

interface ArchitectureProps {
  repoId: string | null;
}

export function Architecture({ repoId }: ArchitectureProps) {
  const [repo, setRepo] = useState<any>(null);
  const [modules, setModules] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (repoId) {
      apiFetch(`/api/repos/${repoId}/tree`)
        .then(res => res.json())
        .then(data => setRepo(data))
        .catch(console.error);
        
      setLoading(true);
      setErrorMsg(null);
      apiFetch(`/api/repos/${repoId}/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'architecture' })
      })
      .then(res => res.json().then(data => ({ status: res.status, data })))
      .then(({ status, data }) => {
        if (status !== 200) {
           setErrorMsg(data.error || 'Analysis failed.');
           setModules([]);
        } else {
           setModules(Array.isArray(data) ? data : []);
        }
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setErrorMsg('Network error.');
        setLoading(false);
      });
    }
  }, [repoId]);

  if (!repoId) {
    return (
      <div className="flex-1 flex items-center justify-center text-muted-foreground p-8 text-sm">
        Please select a repository from the dashboard to view architecture.
      </div>
    );
  }

  const getIcon = (type: string) => {
    switch (type) {
      case 'database': return <Database className="w-6 h-6 text-purple-400" />;
      case 'service': return <Globe className="w-6 h-6 text-blue-400" />;
      case 'worker': return <Cpu className="w-6 h-6 text-orange-400" />;
      case 'frontend': return <LayoutTemplate className="w-6 h-6 text-green-400" />;
      default: return <FolderGit2 className="w-6 h-6 text-foreground" />;
    }
  };

  return (
    <div className="flex flex-col h-full w-full max-w-6xl mx-auto p-8 overflow-y-auto">
      <div className="mb-8 flex items-center justify-between shrink-0">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight mb-2">Project Architecture</h1>
          <p className="text-muted-foreground text-sm">AI mapped system components for {repoId}</p>
        </div>
        {loading && <Loader2 className="w-5 h-5 text-muted-foreground animate-spin" />}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-[calc(100%-100px)]">
        
        {/* Left: AI Mapped Modules */}
        <div className="bg-panel border border-panel-border rounded-xl p-6 overflow-y-auto flex flex-col gap-4">
          <h2 className="text-sm font-medium mb-2 uppercase tracking-wider text-muted-foreground">Detected Modules</h2>
          {loading ? (
             <div className="text-sm text-muted-foreground p-8 text-center border border-panel-border border-dashed rounded-xl">Analyzing repository structure...</div>
          ) : errorMsg ? (
             <div className="text-sm text-red-400 p-8 text-center border border-red-900/50 bg-red-500/5 border-dashed rounded-xl">{errorMsg}</div>
          ) : modules.length === 0 ? (
            <div className="text-sm text-muted-foreground p-8 text-center border border-panel-border border-dashed rounded-xl">No modules mapped.</div>
          ) : modules.map((mod, i) => (
            <motion.div 
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.1 }}
              key={i}
              className="p-4 border border-border rounded-lg bg-background"
            >
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-accent rounded">
                  {getIcon(mod.type)}
                </div>
                <div>
                  <h3 className="font-medium">{mod.name || 'Unknown'}</h3>
                  <span className="text-[10px] uppercase tracking-wider text-muted-foreground">{mod.type || 'module'}</span>
                </div>
              </div>
              <p className="text-xs text-muted-foreground mb-3">{mod.desc}</p>
              {mod.files && mod.files.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {mod.files.map((f: string, j: number) => (
                    <span key={j} className="text-[10px] font-mono px-1.5 py-0.5 bg-accent rounded text-muted-foreground">
                      {f}
                    </span>
                  ))}
                </div>
              )}
            </motion.div>
          ))}
        </div>

        {/* Right: File Tree */}
        <div className="bg-panel border border-panel-border rounded-xl p-6 overflow-y-auto">
          <h2 className="text-sm font-medium mb-4 uppercase tracking-wider text-muted-foreground">Raw File Tree</h2>
          {!repo ? (
             <div className="text-sm text-muted-foreground">Loading tree...</div>
          ) : (
            <div className="space-y-1 font-mono text-xs">
              {repo.tree.map((node: any, i: number) => (
                <div key={i} className="flex items-center gap-2 py-1 px-2 hover:bg-accent rounded text-muted-foreground transition-colors cursor-default">
                  {node.type === 'tree' ? <Folder className="w-3.5 h-3.5 text-blue-400" /> : <FileCode className="w-3.5 h-3.5" />}
                  <span className="truncate">{node.path}</span>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
