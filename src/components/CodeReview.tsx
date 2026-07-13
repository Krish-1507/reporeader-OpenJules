import { apiFetch } from "../utils/api";
import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { AlertTriangle, ShieldAlert, Zap, FileCode, CheckCircle2, Loader2 } from 'lucide-react';

export function CodeReview({ repoId }: { repoId: string | null }) {
  const [issues, setIssues] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (repoId) {
      setLoading(true);
      setErrorMsg(null);
      apiFetch(`/api/repos/${repoId}/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'review' })
      })
      .then(res => res.json().then(data => ({ status: res.status, data })))
      .then(({ status, data }) => {
        if (status !== 200) {
           setErrorMsg(data.error || 'Analysis failed.');
           setIssues([]);
        } else {
           setIssues(Array.isArray(data) ? data : []);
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

  if (!repoId) return <div className="flex-1 flex items-center justify-center text-muted-foreground p-8 text-sm">Please select a repository.</div>;

  const securityCount = issues.filter(i => i.type === 'security').length;
  const bugCount = issues.filter(i => i.type === 'bug').length;
  const perfCount = issues.filter(i => i.type === 'performance').length;

  const getIcon = (type: string) => {
    switch (type) {
      case 'security': return <ShieldAlert className="w-5 h-5 text-red-400" />;
      case 'bug': return <AlertTriangle className="w-5 h-5 text-yellow-400" />;
      case 'performance': return <Zap className="w-5 h-5 text-blue-400" />;
      default: return <FileCode className="w-5 h-5 text-gray-400" />;
    }
  };

  return (
    <div className="flex flex-col h-full w-full max-w-5xl mx-auto p-8 overflow-y-auto">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight mb-2">Automated Code Review</h1>
          <p className="text-muted-foreground text-sm">AI analysis for {repoId}.</p>
        </div>
        <div className="flex items-center gap-4">
          {loading && <Loader2 className="w-5 h-5 text-muted-foreground animate-spin" />}
          <div className="flex flex-col items-end">
            <span className="text-xs text-muted-foreground uppercase tracking-wider font-medium">Risk Score</span>
            <span className="text-2xl font-mono text-yellow-400">{securityCount > 0 ? 'C' : (bugCount > 2 ? 'B' : 'A-')}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="p-4 rounded-xl border border-panel-border bg-panel">
          <div className="text-3xl font-light mb-1">{loading ? '-' : securityCount}</div>
          <div className="text-xs text-muted-foreground uppercase tracking-wider font-medium flex items-center gap-2">
            <ShieldAlert className="w-3 h-3 text-red-400" /> Security
          </div>
        </div>
        <div className="p-4 rounded-xl border border-panel-border bg-panel">
          <div className="text-3xl font-light mb-1">{loading ? '-' : bugCount}</div>
          <div className="text-xs text-muted-foreground uppercase tracking-wider font-medium flex items-center gap-2">
            <AlertTriangle className="w-3 h-3 text-yellow-400" /> Bugs
          </div>
        </div>
        <div className="p-4 rounded-xl border border-panel-border bg-panel">
          <div className="text-3xl font-light mb-1">{loading ? '-' : perfCount}</div>
          <div className="text-xs text-muted-foreground uppercase tracking-wider font-medium flex items-center gap-2">
            <Zap className="w-3 h-3 text-blue-400" /> Perf Smells
          </div>
        </div>
        <div className="p-4 rounded-xl border border-panel-border bg-panel">
          <div className="text-3xl font-light mb-1 text-green-400 flex items-center gap-2">
            {loading ? '-' : 'N/A'} <CheckCircle2 className="w-5 h-5" />
          </div>
          <div className="text-xs text-muted-foreground uppercase tracking-wider font-medium flex items-center gap-2">
            Test Coverage
          </div>
        </div>
      </div>

      <h2 className="text-lg font-medium mb-4">Identified Issues</h2>
      <div className="space-y-3">
        {loading ? (
          <div className="text-sm text-muted-foreground p-8 text-center border border-panel-border border-dashed rounded-xl">Running deep analysis across repository...</div>
        ) : errorMsg ? (
          <div className="text-sm text-red-400 p-8 text-center border border-red-900/50 bg-red-500/5 border-dashed rounded-xl">{errorMsg}</div>
        ) : issues.length === 0 ? (
          <div className="text-sm text-muted-foreground p-8 text-center border border-panel-border border-dashed rounded-xl">No issues found or analysis failed.</div>
        ) : issues.map((issue, idx) => {
          return (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(idx * 0.1, 1) }}
              key={idx} 
              className="flex items-start gap-4 p-4 rounded-xl border border-panel-border bg-panel hover:border-border transition-colors"
            >
              <div className="mt-0.5">
                {getIcon(issue.type)}
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between mb-1">
                  <h3 className="font-medium text-sm">{issue.title || 'Unknown Issue'}</h3>
                  <span className={`text-[10px] uppercase tracking-wider font-medium px-2 py-0.5 rounded bg-accent border border-panel-border`}>
                    {issue.severity || 'low'}
                  </span>
                </div>
                {issue.description && (
                  <p className="text-xs text-muted-foreground mb-2 mt-1">{issue.description}</p>
                )}
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="font-mono bg-accent px-1.5 py-0.5 rounded text-[10px]">{issue.file || 'unknown'}:{issue.line || 0}</span>
                  <button className="hover:text-foreground hover:underline transition-colors">Explain Issue</button>
                  <button className="text-blue-400 hover:text-blue-300 transition-colors">Generate Patch</button>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
