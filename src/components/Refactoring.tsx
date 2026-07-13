import { apiFetch } from "../utils/api";
import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Wrench, SplitSquareHorizontal, MoveRight, Scissors, ArrowRightLeft, Loader2 } from 'lucide-react';

export function Refactoring({ repoId }: { repoId: string | null }) {
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (repoId) {
      setLoading(true);
      setErrorMsg(null);
      apiFetch(`/api/repos/${repoId}/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'refactor' })
      })
      .then(res => res.json().then(data => ({ status: res.status, data })))
      .then(({ status, data }) => {
        if (status !== 200) {
           setErrorMsg(data.error || 'Analysis failed.');
           setSuggestions([]);
        } else {
           setSuggestions(Array.isArray(data) ? data : []);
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

  return (
    <div className="flex flex-col h-full w-full max-w-5xl mx-auto p-8 overflow-y-auto">
      <div className="mb-8 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight mb-2">AI Refactoring</h1>
          <p className="text-muted-foreground text-sm">Suggested architectural improvements and code simplifications.</p>
        </div>
        {loading && <Loader2 className="w-5 h-5 text-muted-foreground animate-spin" />}
      </div>

      <div className="space-y-6">
        {loading ? (
          <div className="text-sm text-muted-foreground p-8 text-center border border-panel-border border-dashed rounded-xl">Analyzing codebase for refactoring opportunities...</div>
        ) : errorMsg ? (
          <div className="text-sm text-red-400 p-8 text-center border border-red-900/50 bg-red-500/5 border-dashed rounded-xl">{errorMsg}</div>
        ) : suggestions.length === 0 ? (
          <div className="text-sm text-muted-foreground p-8 text-center border border-panel-border border-dashed rounded-xl">No refactoring suggestions found.</div>
        ) : suggestions.map((s, i) => {
          return (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i * 0.1, 1) }}
              key={i}
              className="p-6 border border-panel-border rounded-xl bg-panel hover:border-border transition-colors"
            >
              <div className="flex items-start gap-4">
                <div className="p-3 bg-accent rounded">
                  <Wrench className="w-6 h-6 text-foreground" />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-medium mb-1">{s.title || 'Improvement'}</h3>
                  <p className="text-sm text-muted-foreground mb-4">{s.desc}</p>
                  
                  <div className="flex gap-4 mb-4">
                    <div className="flex flex-col">
                      <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Impact</span>
                      <span className="text-sm font-medium">{s.impact || 'Medium'}</span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Effort</span>
                      <span className="text-sm font-medium">{s.effort || 'Medium'}</span>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <button className="px-4 py-2 text-sm font-medium bg-primary text-primary-foreground rounded hover:bg-primary/90 transition-colors">
                      Generate Refactor Patch
                    </button>
                    <button className="px-4 py-2 text-sm font-medium border border-border rounded hover:bg-accent transition-colors">
                      Dismiss
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
