import { apiFetch } from "../utils/api";
import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Search, Github, UploadCloud, Folder, Plus, Loader2 } from 'lucide-react';
import { Repo } from '../types';
import JSZip from 'jszip';

interface DashboardProps {
  onRepoSelect: (id: string) => void;
}

export function Dashboard({ onRepoSelect }: DashboardProps) {
  const [repos, setRepos] = useState<Repo[]>([]);
  const [userName, setUserName] = useState('User');
  const [importing, setImporting] = useState(false);
  const [showGithubInput, setShowGithubInput] = useState(false);
  const [githubUrl, setGithubUrl] = useState('');
  
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const dirInputRef = React.useRef<HTMLInputElement>(null);

  useEffect(() => {
    apiFetch('/api/repos').then(res => res.json()).then(setRepos);
  }, []);

  const sendLocalRepo = async (name: string, tree: any[], fileContents: any[]) => {
    try {
      const res = await apiFetch('/api/repos/import-local', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, tree, fileContents })
      });
      const data = await res.json();
      if (data.error) {
        alert(data.error);
      } else {
        setRepos(prev => [...prev.filter(r => r.id !== data.repo.id), data.repo]);
        onRepoSelect(data.repo.id);
      }
    } catch (err: any) {
      alert(err.message);
    } finally {
      setImporting(false);
    }
  };

  const handleZipUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];
    setImporting(true);
    
    try {
      const zip = await JSZip.loadAsync(file);
      const tree: any[] = [];
      const fileContents: any[] = [];
      
      const filePromises: Promise<void>[] = [];
      
      zip.forEach((relativePath, zipEntry) => {
        if (!zipEntry.dir && !relativePath.includes('node_modules') && !relativePath.includes('.git/')) {
          tree.push({ path: relativePath, type: 'blob' });
          if (fileContents.length < 50 && (relativePath.endsWith('.ts') || relativePath.endsWith('.tsx') || relativePath.endsWith('.js') || relativePath.endsWith('.md') || relativePath.endsWith('.json'))) {
             filePromises.push(
               zipEntry.async('string').then(content => {
                 fileContents.push({ path: relativePath, content: content.substring(0, 8000) });
               })
             );
          }
        }
      });
      
      await Promise.all(filePromises);
      await sendLocalRepo(file.name.replace('.zip', ''), tree, fileContents);
    } catch (err) {
      console.error(err);
      alert("Failed to parse ZIP file.");
      setImporting(false);
    }
    
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDirUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    setImporting(true);
    
    try {
      const tree: any[] = [];
      const fileContents: any[] = [];
      const files = Array.from(e.target.files);
      
      let repoName = 'local-folder';
      if (files.length > 0) {
        const parts = files[0].webkitRelativePath.split('/');
        if (parts.length > 0) repoName = parts[0];
      }
      
      for (const file of files) {
        const path = file.webkitRelativePath || file.name;
        if (!path.includes('node_modules') && !path.includes('.git/')) {
          tree.push({ path, type: 'blob' });
          if (fileContents.length < 50 && (path.endsWith('.ts') || path.endsWith('.tsx') || path.endsWith('.js') || path.endsWith('.md') || path.endsWith('.json'))) {
             const content = await file.text();
             fileContents.push({ path, content: content.substring(0, 8000) });
          }
        }
      }
      
      await sendLocalRepo(repoName, tree, fileContents);
    } catch (err) {
      console.error(err);
      alert("Failed to read directory.");
      setImporting(false);
    }
    
    if (dirInputRef.current) dirInputRef.current.value = '';
  };

  const handleImportGitHub = (e: React.FormEvent) => {
    e.preventDefault();
    if (!githubUrl) return;

    setImporting(true);
    apiFetch('/api/repos/import', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: githubUrl, userName })
    })
    .then(res => res.json())
    .then(data => {
      setImporting(false);
      setShowGithubInput(false);
      setGithubUrl('');
      if (data.error) {
        alert(data.error);
      } else {
        setRepos(prev => [...prev.filter(r => r.id !== data.repo.id), data.repo]);
        onRepoSelect(data.repo.id);
      }
    })
    .catch(err => {
      setImporting(false);
      alert(err.message);
    });
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-8 max-w-5xl mx-auto w-full"
    >
      <div className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight mb-2">Welcome back{userName ? ", " + userName : ""}</h1>
        <p className="text-muted-foreground text-sm">Select a repository to start analyzing or connect a new one.</p>
      </div>

      {showGithubInput ? (
        <form onSubmit={handleImportGitHub} className="mb-8 p-6 rounded-xl border border-panel-border bg-panel flex flex-col gap-4">
          <h3 className="font-medium">Connect GitHub Repository</h3>
          <div className="flex gap-3">
            <input 
              type="text" 
              autoFocus
              placeholder="https://github.com/owner/repo"
              value={githubUrl}
              onChange={e => setGithubUrl(e.target.value)}
              className="flex-1 bg-background border border-panel-border rounded-md px-4 py-2 text-sm focus:outline-none focus:border-border text-foreground"
            />
            <button 
              type="submit"
              disabled={importing || !githubUrl}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors flex items-center gap-2"
            >
              {importing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Github className="w-4 h-4" />}
              {importing ? 'Importing...' : 'Connect'}
            </button>
            <button 
              type="button"
              onClick={() => setShowGithubInput(false)}
              className="px-4 py-2 border border-border rounded-md text-sm font-medium hover:bg-accent transition-colors"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <button 
            onClick={() => setShowGithubInput(true)}
            className="flex flex-col items-center justify-center p-6 rounded-xl border border-panel-border bg-panel hover:bg-accent hover:border-border transition-all group"
          >
            <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
              <Github className="w-5 h-5 text-foreground" />
            </div>
            <span className="font-medium text-sm">Connect GitHub</span>
            <span className="text-xs text-muted-foreground mt-1 text-center">Public or private repos</span>
          </button>
          
          <button 
            onClick={() => fileInputRef.current?.click()}
            className="flex flex-col items-center justify-center p-6 rounded-xl border border-panel-border bg-panel hover:bg-accent hover:border-border transition-all group"
          >
            <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
              {importing ? <Loader2 className="w-5 h-5 animate-spin" /> : <UploadCloud className="w-5 h-5 text-foreground" />}
            </div>
            <span className="font-medium text-sm">Upload ZIP</span>
            <span className="text-xs text-muted-foreground mt-1 text-center">Drop your archive here</span>
          </button>
          <input type="file" accept=".zip" className="hidden" ref={fileInputRef} onChange={handleZipUpload} />

          <button 
            onClick={() => dirInputRef.current?.click()}
            className="flex flex-col items-center justify-center p-6 rounded-xl border border-panel-border bg-panel hover:bg-accent hover:border-border transition-all group"
          >
            <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
              {importing ? <Loader2 className="w-5 h-5 animate-spin" /> : <Folder className="w-5 h-5 text-foreground" />}
            </div>
            <span className="font-medium text-sm">Local Folder</span>
            <span className="text-xs text-muted-foreground mt-1 text-center">Select directory</span>
          </button>
          {/* @ts-expect-error webkitdirectory is non-standard but required for folder selection */}
          <input type="file" webkitdirectory="" directory="" className="hidden" ref={dirInputRef} onChange={handleDirUpload} />
        </div>
      )}

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-medium">Recent Repositories</h2>
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input 
              type="text" 
              placeholder="Search..." 
              className="bg-accent border border-panel-border rounded-md pl-9 pr-3 py-1.5 text-sm focus:outline-none focus:border-border w-64 text-foreground placeholder:text-muted-foreground"
            />
          </div>
        </div>

        <div className="border border-panel-border rounded-lg overflow-hidden bg-panel">
          {repos.length === 0 ? (
             <div className="p-8 text-center text-sm text-muted-foreground">
               No repositories imported yet. Connect one above.
             </div>
          ) : repos.map((repo, i) => (
            <div 
              key={repo.id} 
              onClick={() => onRepoSelect(repo.id)}
              className={`flex items-center justify-between p-4 ${i !== repos.length - 1 ? 'border-b border-panel-border' : ''} hover:bg-accent transition-colors cursor-pointer`}
            >
              <div className="flex items-center gap-3">
                <Github className="w-5 h-5 text-muted-foreground" />
                <div>
                  <div className="font-medium text-sm flex items-center gap-2">
                    {repo.name}
                    {repo.status === 'indexing' && (
                      <span className="px-1.5 py-0.5 rounded text-[10px] bg-blue-500/10 text-blue-400 font-medium tracking-wide uppercase">Indexing</span>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5">{repo.url}</div>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <span className="text-xs text-muted-foreground">Updated {new Date(repo.lastIndexed).toLocaleDateString()}</span>
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    apiFetch(`/api/repos/${repo.id}/summarize`, { method: 'POST' })
                      .then(res => res.json())
                      .then(data => {
                        if(data.summary) alert('Summary generated: ' + data.summary.substring(0, 100) + '...');
                        else alert('Error: ' + data.error);
                      }).catch(err => alert('Failed: ' + err.message));
                  }}
                  className="text-xs font-medium px-3 py-1.5 rounded-md bg-accent text-foreground border border-border hover:bg-border transition-colors"
                >
                  Summarize
                </button>
                <button className="text-xs font-medium px-3 py-1.5 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors">
                  Open
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
